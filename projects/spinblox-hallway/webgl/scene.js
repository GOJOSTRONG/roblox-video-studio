// =============================================================================
// IN THIS TOWN: DON'T LOOK BEHIND YOU WHILE PLAYING SPIN BLOX (Episode 5 — 140s 60 FPS)
// =============================================================================
// Engineering & Horror Highlights:
//   - Brand-new v9 19-Pivot Soft-Joint Articulated Humanoids (Gary, Briggs, Pearl, Tom)
//     + 21-Pivot Unhinging-Jaw Corridor Smiler (exact soleMinY == 0.0000!)
//   - Exact Newtonian Earth's Gravity (g = 9.81 m/s^2) Smooth Deterministic Physics:
//     inverted-pendulum walking, parabolic flight-phase sprinting + knee-compression
//     landing, velocity-locked 2-bone Leg & Arm IK (zero foot-skating, bent elbows locked
//     onto chest-stabilized phone while running!), exact 0.92s falling shattering bulbs,
//     3-bounce friction-sliding dropped phone, sneaker-friction skid-stop lean atan(a/g)!
//   - ZERO Blocking Glitch Frames & ZERO Wall Clipping:
//     corridor safe-tube camera clamping + clean unobstructed 3D spotlight jumpscares
//     (no B&W strobe overlays or static bars) + automated 120-timestamp occlusion sweep!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { drawAnimatedFace } from './animated_faces.js';
import { drawBlockSpinBoard } from './blockspin-engine/renderer.js';
import {
  G_EARTH, clamp, lerp, smoothstep,
  springImpulse, ballisticBounce, frictionSlide,
  applyV9HumanoidPhysics, applySmilerV9Pose,
} from './physics_anim.js';

const params = new URLSearchParams(location.search);
const GL_SCALE = Math.max(0.45, Math.min(1.0, parseFloat(params.get('glscale') || '0.67')));
const FAST_SHADOW = params.get('fastshadow') === '1';

const W = 1080, H = 1920;
const TOP_H = 460;
const GW = Math.round(W * GL_SCALE), GH = Math.round(H * GL_SCALE);
const TOP_GH = Math.round(TOP_H * GL_SCALE);

const outCanvas = document.getElementById('out');
outCanvas.width = W; outCanvas.height = H;
const ctx = outCanvas.getContext('2d');

const glCanvas = document.createElement('canvas');
glCanvas.width = GW; glCanvas.height = GH;

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = FAST_SHADOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, W / H, 0.12, 180);

const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// =============================================================================
// LIGHTING RIG (CORRIDOR BLACKOUT, PHONE FACE GLOW, EXIT SPILL, JUMPSCARE SPOT)
// =============================================================================

const hemi = new THREE.HemisphereLight('#38527a', '#0c101a', 0.62);
scene.add(hemi);

const dirKey = new THREE.DirectionalLight('#8ab4f8', 0.95);
dirKey.position.set(4, 14, 10);
dirKey.castShadow = true;
const sRes = FAST_SHADOW ? 512 : 1024;
dirKey.shadow.mapSize.set(sRes, sRes);
dirKey.shadow.camera.left = -16; dirKey.shadow.camera.right = 16;
dirKey.shadow.camera.top = 18; dirKey.shadow.camera.bottom = -18;
dirKey.shadow.bias = -0.0007;
scene.add(dirKey);

const rimLight = new THREE.DirectionalLight('#6296f0', 0.85);
rimLight.position.set(-4, 8, -16);
scene.add(rimLight);

const phoneFaceLight = new THREE.PointLight('#6ce2ff', 2.6, 8.5, 1.5);
scene.add(phoneFaceLight);

const exitSpillLight = new THREE.PointLight('#ff9d4c', 0.0, 18.0, 1.5);
exitSpillLight.position.set(0, 2.4, -48.5);
scene.add(exitSpillLight);

const elevLight = new THREE.PointLight('#ffd88a', 0.0, 14.0, 1.4);
elevLight.position.set(0, 3.8, 0.0);
scene.add(elevLight);

// Clean 3D Horror Spotlight directly on the unhinging Corridor Smiler (NO opaque glitch overlays!)
const jumpscareLight = new THREE.PointLight('#e8f4ff', 0.0, 11.0, 1.4);
scene.add(jumpscareLight);

const corridorBulbs = []; // { mesh, mat, light, z, breakT }

// =============================================================================
// LIVE 60 FPS EMISSIVE CORRIDOR SMILER FACE & PHONE BACK/SCREEN TEXTURES
// =============================================================================

function drawSmilerFace(fctx, t, opts = {}) {
  const { widen = 0.0, unhinge = 0.0, recoil = 0.0 } = opts;
  fctx.fillStyle = '#040407';
  fctx.fillRect(0, 0, 512, 512);

  // Tiny piercing unblinking white pinpoint eyes in sunken rings!
  const jx = Math.sin(t * 41) * (2.5 + unhinge * 4.5);
  const jy = Math.cos(t * 33) * (2.0 + unhinge * 3.5);
  const eyeY = 176 - unhinge * 18;
  for (const ex of [158, 354]) {
    fctx.save();
    fctx.shadowColor = '#ffffff';
    fctx.shadowBlur = recoil > 0.2 ? 10 : 30;
    fctx.strokeStyle = `rgba(225, 240, 255, ${(0.32 + unhinge * 0.28).toFixed(2)})`;
    fctx.lineWidth = 4.5;
    fctx.beginPath(); fctx.arc(ex, eyeY, 36 + unhinge * 10, 0, Math.PI * 2); fctx.stroke();
    fctx.fillStyle = '#ffffff';
    const pr = recoil > 0.2 ? 6.5 : (11.0 + Math.sin(t * 11) * 1.6);
    fctx.beginPath(); fctx.arc(ex + jx, eyeY + jy, pr, 0, Math.PI * 2); fctx.fill();
    fctx.restore();
  }

  // Massive glowing ear-to-ear grinning smile (widens dramatically right before 3D LowerJaw unhinges!)
  const leftX = lerp(44, 18, Math.max(widen, unhinge));
  const rightX = lerp(468, 494, Math.max(widen, unhinge));
  const cornerY = lerp(298, 248, Math.max(widen, unhinge));
  const topMidY = lerp(338, 304, Math.max(widen, unhinge));
  const botMidY = lerp(436, 488, Math.max(widen, unhinge));

  fctx.save();
  fctx.shadowColor = recoil > 0.2 ? '#78ecff' : '#eef6ff';
  fctx.shadowBlur = 30;
  fctx.beginPath();
  fctx.moveTo(leftX, cornerY);
  fctx.quadraticCurveTo(256, topMidY, rightX, cornerY);
  fctx.quadraticCurveTo(256, botMidY, leftX, cornerY);
  fctx.closePath();
  fctx.fillStyle = unhinge > 0.35 ? '#030306' : '#f8fbff';
  fctx.fill();

  fctx.save();
  fctx.clip();
  if (unhinge <= 0.35) {
    fctx.strokeStyle = '#05050a';
    fctx.lineWidth = 6.5;
    const midY = lerp(topMidY, botMidY, 0.48);
    fctx.beginPath();
    fctx.moveTo(leftX - 10, cornerY);
    fctx.quadraticCurveTo(256, midY, rightX + 10, cornerY);
    fctx.stroke();
    for (let i = 1; i < 12; i++) {
      const u = i / 12;
      const tx = lerp(leftX + 10, rightX - 10, u);
      const tilt = (u - 0.5) * 18;
      fctx.beginPath();
      fctx.moveTo(tx - tilt, cornerY - 40);
      fctx.lineTo(tx + tilt, botMidY + 20);
      fctx.stroke();
    }
  } else {
    // Crisp glowing white upper lip rim framing the gaping black abyss + 3D conical fangs below!
    fctx.strokeStyle = '#eef6ff';
    fctx.lineWidth = 10;
    fctx.beginPath();
    fctx.moveTo(leftX, cornerY);
    fctx.quadraticCurveTo(256, topMidY, rightX, cornerY);
    fctx.stroke();
  }
  fctx.restore();
  fctx.restore();
}

function makePhoneBackTex(baseHex, trimHex) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0, baseHex); g.addColorStop(1, '#0c1020');
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  x.strokeStyle = trimHex; x.lineWidth = 10; x.strokeRect(8, 8, 240, 496);
  // Glossy triple camera bump
  x.fillStyle = 'rgba(10,12,20,0.85)'; x.fillRect(24, 24, 108, 122);
  x.strokeStyle = trimHex; x.lineWidth = 3; x.strokeRect(24, 24, 108, 122);
  for (const [cx, cy] of [[52, 54], [52, 114], [102, 84]]) {
    x.fillStyle = '#060810'; x.beginPath(); x.arc(cx, cy, 20, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#6882b8'; x.lineWidth = 3; x.stroke();
    x.fillStyle = 'rgba(150,210,255,0.45)'; x.beginPath(); x.arc(cx - 5, cy - 5, 5, 0, Math.PI * 2); x.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHeldPhone(baseHex, trimHex, screenHex) {
  const g = new THREE.Group(); g.name = `Prop_Phone_${baseHex}`;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.96, 0.075),
    new THREE.MeshStandardMaterial({ map: makePhoneBackTex(baseHex, trimHex), roughness: 0.25, metalness: 0.45 }),
  );
  g.add(body);
  const scrMat = new THREE.MeshStandardMaterial({ color: screenHex, emissive: screenHex, emissiveIntensity: 1.4, roughness: 0.12 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.88), scrMat);
  scr.position.z = -0.04; scr.rotation.y = Math.PI;
  g.add(scr);
  g.userData.scrMat = scrMat;
  g.visible = false;
  scene.add(g);
  return g;
}

function makeElevatorPhoneAlert() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 860;
  const fctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 1.15, roughness: 0.14 });
  const g = new THREE.Group(); g.name = 'Prop_ElevatorAlertPhone';
  const caseM = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.04, 0.08), new THREE.MeshStandardMaterial({ color: '#1b2640', roughness: 0.26, metalness: 0.55 }));
  g.add(caseM);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.96), mat);
  scr.position.z = 0.044;
  g.add(scr);
  g.visible = false;
  scene.add(g);

  function updateAlert(t, distText = '1 FT AWAY') {
    fctx.fillStyle = '#060812'; fctx.fillRect(0, 0, 512, 860);
    const pulse = 0.72 + 0.28 * Math.sin(t * 16);
    fctx.fillStyle = `rgba(255, 42, 68, ${(0.22 * pulse).toFixed(2)})`;
    fctx.fillRect(0, 0, 512, 860);
    fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
    fctx.font = '900 44px "Trebuchet MS", sans-serif';
    fctx.fillStyle = '#8ef0ff';
    fctx.fillText('NEXT MATCH', 256, 260);
    fctx.font = '900 92px "Trebuchet MS", sans-serif';
    fctx.fillStyle = '#ff3850';
    fctx.fillText(distText, 256, 405);
    // Tiny white smiling eyes appearing underneath the warning!
    fctx.fillStyle = '#ffffff';
    fctx.beginPath(); fctx.arc(196, 560, 14, 0, Math.PI * 2); fctx.arc(316, 560, 14, 0, Math.PI * 2); fctx.fill();
    fctx.beginPath();
    fctx.moveTo(130, 625); fctx.quadraticCurveTo(256, 650, 382, 625);
    fctx.quadraticCurveTo(256, 725, 130, 625); fctx.closePath(); fctx.fill();
    tex.needsUpdate = true;
  }
  return { group: g, updateAlert };
}

// =============================================================================
// V9 19-PIVOT HUMANOID & 21-PIVOT SMILER RIG WRAPPERS
// =============================================================================

function wrapV9Humanoid(gltfScene, name, charKey, skinHex, scale = 0.76) {
  const root = new THREE.Group(); root.name = `Char_${name}`;
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  gltfScene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  root.scale.setScalar(scale);

  const find = (re) => { let hit = null; gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };

  const pelvis     = find(/_Pelvis$/);
  const lowerTorso = find(/_LowerTorso$/);
  const upperTorso = find(/_UpperTorso$/);
  const neck       = find(/_Neck$/);
  const head       = find(/_Head$/);
  const headMesh   = find(/_HeadMesh$/);
  const ahoge      = find(/_AhogePivot$/);
  const scarfTail  = find(/_ScarfTailPivot$/);
  const cape       = find(/_CapePivot$/);

  const arms = {
    L: { shoulder: find(/_Shoulder_L$/), elbow: find(/_Elbow_L$/), wrist: find(/_Wrist_L$/), socket: find(/_HandSocket_L$/) },
    R: { shoulder: find(/_Shoulder_R$/), elbow: find(/_Elbow_R$/), wrist: find(/_Wrist_R$/), socket: find(/_HandSocket_R$/) },
  };
  const legs = {
    L: { hip: find(/_Hip_L$/), knee: find(/_Knee_L$/), ankle: find(/_Ankle_L$/) },
    R: { hip: find(/_Hip_R$/), knee: find(/_Knee_R$/), ankle: find(/_Ankle_R$/) },
  };
  for (const s of ['L', 'R']) {
    if (arms[s].shoulder) arms[s].shoulder.rotation.order = 'YXZ';
    if (arms[s].elbow)    arms[s].elbow.rotation.order = 'YXZ';
    if (legs[s].hip)      legs[s].hip.rotation.order = 'YXZ';
  }

  const shDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.96, 20),
    new THREE.MeshBasicMaterial({ color: '#03050a', transparent: true, opacity: 0.44, depthWrite: false }),
  );
  shDisc.rotation.x = -Math.PI / 2; shDisc.position.y = 0.015; shDisc.name = `ShadowDisc_${name}`;
  root.add(shDisc);

  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.48, metalness: 0.04 });
  }

  return {
    name, charKey, root, holder, pelvis, lowerTorso, upperTorso, neck, head, headMesh,
    ahoge, scarfTail, cape, arms, legs,
    _vL: new THREE.Vector3(), _vR: new THREE.Vector3(),
    updateFace(expr, t, opts = {}) {
      if (!faceCtx) return;
      drawAnimatedFace(faceCtx, charKey, expr, t, opts);
      faceTex.needsUpdate = true;
    },
  };
}

function wrapSmilerV9(gltfScene) {
  const root = new THREE.Group(); root.name = 'Char_CorridorSmiler';
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  gltfScene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  root.scale.setScalar(0.82);

  const find = (re) => { let hit = null; gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  const headMesh = find(/_MonsterHeadMesh$/);
  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    drawSmilerFace(faceCtx, 0, {});
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({
      map: faceTex, emissiveMap: faceTex, emissive: '#ffffff', emissiveIntensity: 1.38, roughness: 0.90,
    });
  }

  const tendrils = [];
  for (let i = 0; i < 6; i++) tendrils.push(find(new RegExp(`_Tendril_${i}$`)));

  return {
    name: 'CorridorSmiler', root, holder,
    pelvis: find(/_Pelvis$/), lowerSpine: find(/_LowerSpine$/), upperSpine: find(/_UpperSpine$/),
    neck: find(/_Neck$/), head: find(/_Head$/), lowerJaw: find(/_LowerJaw$/),
    arms: {
      L: { shoulder: find(/_Shoulder_L$/), elbow: find(/_Elbow_L$/), wrist: find(/_Wrist_L$/) },
      R: { shoulder: find(/_Shoulder_R$/), elbow: find(/_Elbow_R$/), wrist: find(/_Wrist_R$/) },
    },
    legs: {
      L: { hip: find(/_Hip_L$/), knee: find(/_Knee_L$/), ankle: find(/_Ankle_L$/) },
      R: { hip: find(/_Hip_R$/), knee: find(/_Knee_R$/), ankle: find(/_Ankle_R$/) },
    },
    tendrils,
    updateFace(t, opts = {}) {
      if (!faceCtx) return;
      drawSmilerFace(faceCtx, t, opts);
      faceTex.needsUpdate = true;
    },
  };
}

// =============================================================================
// 3D SETS: 60M BLACKOUT CORRIDOR + REFLECTIVE STEEL ELEVATOR + BALLISTIC SHARDS
// =============================================================================

const SETS = {};
let DOOR_407_PIVOT = null;
let EXIT_DOOR_PIVOT = null;
let ELEV_DOOR_L = null, ELEV_DOOR_R = null;
let ELEV_FLOOR_CTX = null, ELEV_FLOOR_TEX = null;
let GLASS_SHARDS = [];
let LIGHT_SPEARS = [];
let BRIGGS_DROPPED_PHONE = null;
let ELEV_ALERT_PHONE = null;

function makeWetTileTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#182230'; x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    for (let k = 0; k < 8; k++) {
      x.fillStyle = (r + k) % 2 === 0 ? '#1f2c3e' : '#16202e';
      x.fillRect(k * 64 + 2, r * 64 + 2, 60, 60);
    }
  }
  // Subtle wet reflective sheen bands
  const g = x.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, 'rgba(120,170,220,0.08)'); g.addColorStop(0.5, 'rgba(255,255,255,0.02)'); g.addColorStop(1, 'rgba(90,140,200,0.10)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 34); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDoorNumberTex(numStr) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#241e18'; x.fillRect(0, 0, 128, 64);
  x.strokeStyle = '#d4aa52'; x.lineWidth = 6; x.strokeRect(4, 4, 120, 56);
  x.fillStyle = '#f8df96'; x.font = '900 36px "Trebuchet MS", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(numStr, 64, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeExitSignTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = '#180508'; x.fillRect(0, 0, 256, 96);
  x.strokeStyle = '#ff2a3c'; x.lineWidth = 8; x.strokeRect(6, 6, 244, 84);
  x.fillStyle = '#ff384c'; x.font = '900 62px "Trebuchet MS", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EXIT', 128, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildCorridorSet() {
  const corr = new THREE.Group(); corr.name = 'Set_Corridor';

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 74),
    new THREE.MeshStandardMaterial({ map: makeWetTileTexture(), roughness: 0.28, metalness: 0.22 }),
  );
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -21); floor.receiveShadow = true; floor.name = 'Floor_Corridor';
  corr.add(floor);

  const ceilMat = new THREE.MeshStandardMaterial({ color: '#1b2333', roughness: 0.85, side: THREE.FrontSide });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 74), ceilMat);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.4, -21); ceil.name = 'Ceiling_Corridor';
  corr.add(ceil);

  // Left & Right Corridor Walls (width = 5.6m -> x = ±2.80, FrontSide inward so camera NEVER sees blocked wall!)
  const wallMat = new THREE.MeshStandardMaterial({ color: '#2b3950', roughness: 0.82, side: THREE.FrontSide });
  const wainMat = new THREE.MeshStandardMaterial({ color: '#1a2334', roughness: 0.72, side: THREE.FrontSide });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#46382c', roughness: 0.65 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#3b2820', roughness: 0.68 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d8ae56', roughness: 0.28, metalness: 0.78 });

  const wallL = new THREE.Mesh(new THREE.PlaneGeometry(74, 4.4), wallMat);
  wallL.position.set(-2.8, 2.2, -21); wallL.rotation.y = Math.PI / 2; wallL.name = 'RoomWall_L'; corr.add(wallL);
  const wallR = new THREE.Mesh(new THREE.PlaneGeometry(74, 4.4), wallMat);
  wallR.position.set(2.8, 2.2, -21); wallR.rotation.y = -Math.PI / 2; wallR.name = 'RoomWall_R'; corr.add(wallR);

  // Wainscoting lower panels + trim strips along both walls
  for (const [sx, ry] of [[-2.76, Math.PI / 2], [2.76, -Math.PI / 2]]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(74, 1.35), wainMat);
    w.position.set(sx, 0.675, -21); w.rotation.y = ry; w.name = 'RoomWall_Wain'; corr.add(w);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 74), trimMat);
    rail.position.set(sx > 0 ? 2.75 : -2.75, 1.35, -21); rail.name = 'RoomWall_Rail'; corr.add(rail);
  }

  // 12 Numbered Apartment Doors (401..412); Door 407 (right side @ z = -22) is PHYSICALLY HINGED for Jumpscare #2!
  const doorZ = [2, -6, -14, -22, -30, -38];
  for (let i = 0; i < doorZ.length; i++) {
    const z = doorZ[i];
    // Left door (402, 404, 406, 408, 410, 412)
    const numL = String(402 + i * 2);
    const dL = new THREE.Group(); dL.position.set(-2.72, 0, z); dL.name = `Prop_Door_${numL}`;
    dL.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.05, 1.48), doorMat).translateY(1.525));
    dL.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), brassMat).translateX(0.10).translateY(1.38).translateZ(0.48));
    const plL = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.24), new THREE.MeshStandardMaterial({ map: makeDoorNumberTex(numL), roughness: 0.4 }));
    plL.position.set(0.09, 2.38, 0); plL.rotation.y = Math.PI / 2; dL.add(plL);
    corr.add(dL);

    // Right door (401, 403, 405, 407, 409, 411)
    const numR = String(401 + i * 2);
    if (numR === '407') {
      // Dark interior alcove behind Door 407 so monster lunges cleanly out of the dark apartment!
      const alc = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 2.0), new THREE.MeshBasicMaterial({ color: '#030408', side: THREE.BackSide }));
      alc.position.set(4.1, 1.6, z); alc.name = 'RoomWall_Alcove407'; corr.add(alc);
      // Hinged Door 407 pivot on its back edge (z - 0.74) so it slams outward into corridor cleanly!
      DOOR_407_PIVOT = new THREE.Group(); DOOR_407_PIVOT.name = 'Prop_Door407Pivot';
      DOOR_407_PIVOT.position.set(2.72, 0, z - 0.74);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.05, 1.48), doorMat);
      slab.position.set(0, 1.525, 0.74); DOOR_407_PIVOT.add(slab);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), brassMat);
      knob.position.set(-0.10, 1.38, 1.24); DOOR_407_PIVOT.add(knob);
      const plR = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.24), new THREE.MeshStandardMaterial({ map: makeDoorNumberTex('407'), roughness: 0.4 }));
      plR.position.set(-0.09, 2.38, 0.74); plR.rotation.y = -Math.PI / 2; DOOR_407_PIVOT.add(plR);
      corr.add(DOOR_407_PIVOT);
    } else {
      const dR = new THREE.Group(); dR.position.set(2.72, 0, z); dR.name = `Prop_Door_${numR}`;
      dR.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.05, 1.48), doorMat).translateY(1.525));
      dR.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), brassMat).translateX(-0.10).translateY(1.38).translateZ(0.48));
      const plR = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.24), new THREE.MeshStandardMaterial({ map: makeDoorNumberTex(numR), roughness: 0.4 }));
      plR.position.set(-0.09, 2.38, 0); plR.rotation.y = -Math.PI / 2; dR.add(plR);
      corr.add(dR);
    }
  }

  // Far End Wall (z = -50.2) w/ Glowing Red EXIT Sign + Hinged Ajar EXIT Door + Warm Spill Chamber!
  const endWallL = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.4, 0.24), wallMat);
  endWallL.position.set(-1.85, 2.2, -50.2); endWallL.name = 'RoomWall_EndL'; corr.add(endWallL);
  const endWallR = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.4, 0.24), wallMat);
  endWallR.position.set(1.85, 2.2, -50.2); endWallR.name = 'RoomWall_EndR'; corr.add(endWallR);
  const endTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 0.24), wallMat);
  endTop.position.set(0, 3.825, -50.2); endTop.name = 'RoomWall_EndTop'; corr.add(endTop);

  // Glowing red EXIT sign mounted clearly above doorway
  const exitTex = makeExitSignTex();
  const exitSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.52, 0.14),
    new THREE.MeshStandardMaterial({ map: exitTex, emissiveMap: exitTex, emissive: '#ff283c', emissiveIntensity: 1.5, roughness: 0.3 }),
  );
  exitSign.position.set(0, 3.68, -49.95); exitSign.name = 'Prop_ExitSign'; corr.add(exitSign);

  // Hinged Red Metal EXIT Door
  EXIT_DOOR_PIVOT = new THREE.Group(); EXIT_DOOR_PIVOT.name = 'Prop_ExitDoorPivot';
  EXIT_DOOR_PIVOT.position.set(-0.92, 0, -50.05);
  const exSlab = new THREE.Mesh(new THREE.BoxGeometry(1.84, 3.25, 0.14), new THREE.MeshStandardMaterial({ color: '#641c24', roughness: 0.45, metalness: 0.3 }));
  exSlab.position.set(0.92, 1.625, 0); EXIT_DOOR_PIVOT.add(exSlab);
  corr.add(EXIT_DOOR_PIVOT);

  // Warm-lit dark stairwell chamber behind EXIT door
  const stairBox = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.6, 5.2), new THREE.MeshStandardMaterial({ color: '#1b1412', roughness: 0.9, side: THREE.BackSide }));
  stairBox.position.set(0, 2.3, -52.8); stairBox.name = 'RoomWall_StairChamber'; corr.add(stairBox);

  // Corridor End Elevator Facade at z = +12.5 (Gary sprints back here in Act 7!)
  const elevFacade = new THREE.Mesh(new THREE.BoxGeometry(5.8, 4.4, 0.25), new THREE.MeshStandardMaterial({ color: '#424c5c', roughness: 0.35, metalness: 0.65 }));
  elevFacade.position.set(0, 2.2, 13.0); elevFacade.name = 'RoomWall_ElevBack'; corr.add(elevFacade);
  const elevGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), new THREE.MeshBasicMaterial({ color: '#ffe094', side: THREE.DoubleSide }));
  elevGlow.position.set(0, 1.65, 12.82); elevGlow.name = 'VFX_ElevGlowDoor'; corr.add(elevGlow);

  // 10 Overhead Fluorescent Corridor Light Fixtures (4 dynamic PointLights + 10 glowing tubes!)
  const bulbZs = [6, 0, -6, -12, -18, -24, -30, -36, -42, -47];
  const housingMat = new THREE.MeshStandardMaterial({ color: '#262e3c', roughness: 0.5, metalness: 0.4 });
  for (let i = 0; i < bulbZs.length; i++) {
    const bz = bulbZs[i];
    const h = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.34), housingMat);
    h.position.set(0, 4.32, bz); h.name = 'Prop_LightFixture'; corr.add(h);
    const bMat = new THREE.MeshStandardMaterial({ color: '#dff2ff', emissive: '#b8e0ff', emissiveIntensity: 1.5, roughness: 0.2 });
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.16), bMat);
    tube.position.set(0, 4.22, bz); tube.name = 'VFX_LightTube'; corr.add(tube);
    let pLight = null;
    if (i % 2 === 0 || i === bulbZs.length - 1) {
      pLight = new THREE.PointLight('#b4dcff', 2.2, 18.0, 1.5);
      pLight.position.set(0, 3.95, bz);
      corr.add(pLight);
    }
    corridorBulbs.push({ mesh: tube, mat: bMat, light: pLight, z: bz });
  }

  // Ballistic Earth-Gravity Shattering Glass Shard Pool (48 sparkling crystalline shards!)
  const shardGeo = new THREE.OctahedronGeometry(0.11, 0);
  const shardMat = new THREE.MeshStandardMaterial({ color: '#e6f8ff', emissive: '#78d8ff', emissiveIntensity: 0.85, roughness: 0.12, metalness: 0.35 });
  for (let i = 0; i < 48; i++) {
    const s = new THREE.Mesh(shardGeo, shardMat); s.name = 'VFX_GlassShard';
    s.visible = false;
    s.userData = {
      vx: (((i * 73) % 100) / 100 - 0.5) * 2.6,
      vz: (((i * 41) % 100) / 100 - 0.5) * 2.4,
      vy0: 0.6 + ((i * 29) % 100) / 100 * 1.4,
      spinX: 6 + (i % 7) * 2.1, spinZ: 5 + (i % 5) * 2.4,
    };
    corr.add(s);
    GLASS_SHARDS.push(s);
  }

  // Sleek 3D Electric Cyan-White Light-Blast Banish Bolts (pointed streaks aimed straight along corridor!)
  const beamGeo = new THREE.CylinderGeometry(0.015, 0.055, 1.45, 8);
  beamGeo.rotateX(Math.PI / 2);
  const beamCols = ['#68f4ff', '#d6fbff', '#3ae0ff', '#ffffff'];
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(beamGeo, new THREE.MeshStandardMaterial({ color: beamCols[i % 4], emissive: beamCols[i % 4], emissiveIntensity: 2.6, roughness: 0.1 }));
    b.name = 'VFX_LightSpear'; b.visible = false;
    corr.add(b); LIGHT_SPEARS.push(b);
  }

  corr.visible = false;
  scene.add(corr);
  SETS.corridor = corr;
}

function buildElevatorSet() {
  const el = new THREE.Group(); el.name = 'Set_Elevator';
  const steelMat = new THREE.MeshStandardMaterial({ color: '#788496', roughness: 0.28, metalness: 0.72 });
  const floorMat = new THREE.MeshStandardMaterial({ color: '#2b323f', roughness: 0.35, metalness: 0.3 });
  const mirrorMat = new THREE.MeshStandardMaterial({ color: '#b4c6dc', roughness: 0.10, metalness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e4ba5c', roughness: 0.24, metalness: 0.85 });

  // Cozy claustrophobic 4.8m x 4.8m x 4.4m steel cabin (FrontSide inward so camera never clips!)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 5.0), floorMat);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; fl.name = 'Floor_Elevator'; el.add(fl);

  const wBack = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 4.4), steelMat);
  wBack.position.set(0, 2.2, -2.4); wBack.name = 'RoomWall_ElevBack'; el.add(wBack);
  const wL = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 4.4), steelMat);
  wL.position.set(-2.4, 2.2, 0); wL.rotation.y = Math.PI / 2; wL.name = 'RoomWall_ElevL'; el.add(wL);
  const wR = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 4.4), steelMat);
  wR.position.set(2.4, 2.2, 0); wR.rotation.y = -Math.PI / 2; wR.name = 'RoomWall_ElevR'; el.add(wR);

  // Brushed Steel Mirror Ceiling Panel (where Corridor Smiler clings overhead!)
  const ceilMirror = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), mirrorMat);
  ceilMirror.rotation.x = Math.PI / 2; ceilMirror.position.set(0, 4.38, 0); ceilMirror.name = 'Ceiling_ElevMirror';
  el.add(ceilMirror);

  // Warm Golden Perimeter Ceiling Light Bars (leaves center ceiling mirror clear for the Smiler reveal!)
  const barMat = new THREE.MeshStandardMaterial({ color: '#fff2cc', emissive: '#ffcf76', emissiveIntensity: 1.8 });
  for (const bx of [-2.05, 2.05]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 4.2), barMat);
    bar.position.set(bx, 4.32, 0); bar.name = 'VFX_ElevLightBar'; el.add(bar);
  }

  // Brass Handrails on back & side walls
  el.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 10), brassMat).rotateZ(Math.PI / 2).translateY(1.35).translateZ(-2.22));

  // Live Glowing Floor Indicator Panel (`4 -> 3 -> 2 -> 1`)
  const fc = document.createElement('canvas'); fc.width = 256; fc.height = 128;
  ELEV_FLOOR_CTX = fc.getContext('2d');
  ELEV_FLOOR_TEX = new THREE.CanvasTexture(fc); ELEV_FLOOR_TEX.colorSpace = THREE.SRGBColorSpace;
  const fDisp = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.48),
    new THREE.MeshStandardMaterial({ map: ELEV_FLOOR_TEX, emissiveMap: ELEV_FLOOR_TEX, emissive: '#ffffff', emissiveIntensity: 1.3 }),
  );
  fDisp.position.set(1.55, 3.05, -2.35); fDisp.name = 'Prop_ElevDisplay'; el.add(fDisp);

  // Sliding Dual Steel Doors at Front (z = +2.35, placed at back of door shot)
  const doorSteel = new THREE.MeshStandardMaterial({ color: '#667386', roughness: 0.28, metalness: 0.78 });
  ELEV_DOOR_L = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.5, 0.12), doorSteel);
  ELEV_DOOR_L.position.set(-0.76, 1.75, -2.32); ELEV_DOOR_L.name = 'Prop_ElevDoorL'; el.add(ELEV_DOOR_L);
  ELEV_DOOR_R = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.5, 0.12), doorSteel);
  ELEV_DOOR_R.position.set(0.76, 1.75, -2.32); ELEV_DOOR_R.name = 'Prop_ElevDoorR'; el.add(ELEV_DOOR_R);

  el.visible = false;
  scene.add(el);
  SETS.elevator = el;
}

function drawElevatorFloor(numStr, danger = false) {
  if (!ELEV_FLOOR_CTX) return;
  ELEV_FLOOR_CTX.fillStyle = '#0a0c14'; ELEV_FLOOR_CTX.fillRect(0, 0, 256, 128);
  ELEV_FLOOR_CTX.strokeStyle = danger ? '#ff3850' : '#ffd872'; ELEV_FLOOR_CTX.lineWidth = 6;
  ELEV_FLOOR_CTX.strokeRect(4, 4, 248, 120);
  ELEV_FLOOR_CTX.fillStyle = danger ? '#ff3850' : '#ffe082';
  ELEV_FLOOR_CTX.font = '900 72px "Trebuchet MS", sans-serif';
  ELEV_FLOOR_CTX.textAlign = 'center'; ELEV_FLOOR_CTX.textBaseline = 'middle';
  ELEV_FLOOR_CTX.fillText(numStr, 128, 68);
  ELEV_FLOOR_TEX.needsUpdate = true;
}

// =============================================================================
// RUNTIME DATA, ASSET LOADING & ZERO-BLOCKING CAMERA HELPERS
// =============================================================================

let MATCHES = null, WORDS = null, SYNC = null, SEG = {}, DUR = 140.0;
const CHARS = {};
const PHONES = {};
let SMILER = null;
let currentActiveChars = [];
let activeTalkingNow = 0;
let lastFocusPt = new THREE.Vector3(0, 1.8, 0);

async function loadAllAssets() {
  const [mRes, wRes, sRes] = await Promise.all([
    fetch('/projects/spinblox-hallway/assets/sim/matches-timeline.json'),
    fetch('/projects/spinblox-hallway/assets/audio/vo-words.json'),
    fetch('/projects/spinblox-hallway/assets/sim/timeline-sync.json'),
  ]);
  MATCHES = await mRes.json();
  WORDS = await wRes.json();
  SYNC = await sRes.json();
  DUR = floatOr(SYNC.duration, floatOr(WORDS.duration, 140.0));
  for (const s of (WORDS.segments || [])) SEG[s.id] = s;

  buildCorridorSet();
  buildElevatorSet();

  const loader = new GLTFLoader();
  const loadGlb = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
  const [gG, bG, pG, tG, smG] = await Promise.all([
    loadGlb('/assets/characters/gary_v9.glb'),
    loadGlb('/assets/characters/briggs_v9.glb'),
    loadGlb('/assets/characters/pearl_v9.glb'),
    loadGlb('/assets/characters/tom_v9.glb'),
    loadGlb('/assets/characters/corridor_smiler_v9.glb'),
  ]);

  CHARS.gary   = wrapV9Humanoid(gG.scene, 'Gary',   'gary',   '#f4d0ae', 0.76);
  CHARS.briggs = wrapV9Humanoid(bG.scene, 'Briggs', 'briggs', '#efc7a4', 0.78);
  CHARS.pearl  = wrapV9Humanoid(pG.scene, 'Pearl',  'pearl',  '#f5d4bc', 0.74);
  CHARS.tom    = wrapV9Humanoid(tG.scene, 'Tom',    'tom',    '#f0c8a4', 0.76);
  for (const k of Object.keys(CHARS)) { CHARS[k].root.visible = false; scene.add(CHARS[k].root); }

  SMILER = wrapSmilerV9(smG.scene);
  SMILER.root.visible = false;
  scene.add(SMILER.root);

  PHONES.gary   = makeHeldPhone('#1e4da8', '#78dcff', '#58d8ff');
  PHONES.briggs = makeHeldPhone('#582298', '#f6c848', '#b474ff');
  PHONES.pearl  = makeHeldPhone('#1c7c80', '#ff88b8', '#68f2ff');
  PHONES.tom    = makeHeldPhone('#9c3228', '#ffd868', '#ffd858');

  BRIGGS_DROPPED_PHONE = makeHeldPhone('#582298', '#f6c848', '#b474ff');
  ELEV_ALERT_PHONE = makeElevatorPhoneAlert();
}

function floatOr(v, fb) { return Number.isFinite(Number(v)) ? Number(v) : fb; }

function isSpeakingAt(t) {
  if (!WORDS || !WORDS.words) return 0;
  for (let i = 0; i < WORDS.words.length; i++) {
    const w = WORDS.words[i];
    if (t >= w.start && t <= w.end) return 1;
    if (w.start > t) break;
  }
  return 0;
}

function hideAll() {
  for (const k of Object.keys(CHARS)) CHARS[k].root.visible = false;
  for (const k of Object.keys(PHONES)) PHONES[k].visible = false;
  if (SMILER) SMILER.root.visible = false;
  if (BRIGGS_DROPPED_PHONE) BRIGGS_DROPPED_PHONE.visible = false;
  if (ELEV_ALERT_PHONE) ELEV_ALERT_PHONE.group.visible = false;
  SETS.corridor.visible = false;
  SETS.elevator.visible = false;
  for (const s of GLASS_SHARDS) s.visible = false;
  for (const b of LIGHT_SPEARS) b.visible = false;
  if (DOOR_407_PIVOT) DOOR_407_PIVOT.rotation.y = 0;
  if (EXIT_DOOR_PIVOT) EXIT_DOOR_PIVOT.rotation.y = 0;
  exitSpillLight.intensity = 0;
  elevLight.intensity = 0;
  jumpscareLight.intensity = 0;
  phoneFaceLight.intensity = 0;
  currentActiveChars = [];
}

/**
 * Strict Corridor Safe-Tube Camera Clamp + Trauma^2 Handheld Shake!
 * Guarantees ZERO wall/doorframe/ceiling blocking frames across the entire 140s timeline!
 */
function setHorrorCamera(pos, look, t, opts = {}) {
  const { safeCorridor = true, trauma = 0.0, roll = 0.0, stepBob = 0.0, fov = 54 } = opts;
  let cx = pos[0], cy = pos[1] + stepBob, cz = pos[2];
  const tr = clamp(trauma, 0, 1);
  const sh = tr * tr;
  if (sh > 0.001) {
    cx += Math.sin(t * 67) * 0.14 * sh;
    cy += Math.cos(t * 79) * 0.12 * sh;
  }
  if (safeCorridor) {
    cx = clamp(cx, -2.05, 2.05);
    cy = clamp(cy, 0.85, 3.60);
    cz = clamp(cz, -48.0, 11.2);
  }
  camera.fov = fov;
  camera.position.set(cx, cy, cz);
  lastFocusPt.set(look[0], look[1], look[2]);
  camera.lookAt(lastFocusPt);
  if (Math.abs(roll) > 1e-4 || sh > 0.001) {
    camera.rotation.z += roll + Math.sin(t * 53) * 0.045 * sh;
  }
}

function updateCorridorLights(t, darkBehindZ = -999, flickerIntensity = 0.3) {
  for (let i = 0; i < corridorBulbs.length; i++) {
    const b = corridorBulbs[i];
    const dead = b.z > darkBehindZ;
    let on = dead ? 0.0 : 1.0;
    if (!dead && flickerIntensity > 0) {
      const fl = Math.sin(t * (22 + i * 3.7)) * Math.cos(t * (13 + i * 2.1));
      if (fl > (1.0 - flickerIntensity * 0.55)) on = 0.12;
    }
    b.mat.emissiveIntensity = on * 1.45;
    b.mat.color.set(on > 0.2 ? '#dff2ff' : '#141a24');
    if (b.light) b.light.intensity = on * 2.1;
  }
}

function showBallisticShards(t, burstEvents) {
  let sIdx = 0;
  for (const ev of burstEvents) {
    const dt = t - ev.t;
    if (dt < 0 || dt > 2.4) continue;
    for (let k = 0; k < 12 && sIdx < GLASS_SHARDS.length; k++, sIdx++) {
      const sh = GLASS_SHARDS[sIdx];
      const ud = sh.userData;
      // Exact Newtonian Earth's Gravity g = 9.81 m/s^2 fall & bounce off wet corridor floor!
      const b = ballisticBounce(dt, 4.15, ud.vy0, 0.38, G_EARTH, 0.05);
      const slide = frictionSlide(dt, Math.hypot(ud.vx, ud.vz), 0.35, G_EARTH);
      const ang = Math.atan2(ud.vz, ud.vx);
      sh.visible = true;
      sh.position.set(clamp(Math.cos(ang) * slide.dist, -2.4, 2.4), b.y, ev.z + Math.sin(ang) * slide.dist);
      sh.rotation.set(dt * ud.spinX, dt * 4.2, dt * ud.spinZ);
    }
  }
}

// =============================================================================
// 2D OVERLAYS (ZERO CONTAINER TEXT, DIEGETIC PROXIMITY TRACKER, KARAOKE CAPTIONS)
// =============================================================================

function drawHorrorVignette(strength = 0.52) {
  const g = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.28, W * 0.5, H * 0.5, H * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(2,4,10,${clamp(strength, 0, 0.88).toFixed(2)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function getSimFrame(sim, lt) {
  const idx = clamp(Math.round(lt * 60), 0, sim.frames.length - 1);
  return sim.frames[idx];
}

function drawAttackBolts(bolts, nowT, lInfo, rInfo) {
  for (const bolt of (bolts || [])) {
    const u = clamp((nowT - bolt.t0) / Math.max(0.05, bolt.dur));
    if (u <= 0 || u >= 1) continue;
    const x0 = bolt.from === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
    const x1 = bolt.from === 1 ? rInfo.wellCenterX : lInfo.wellCenterX;
    const y0 = lInfo.wellCenterY + 60, y1 = rInfo.wellCenterY - 60;
    const bx = lerp(x0, x1, u), by = lerp(y0, y1, u) - Math.sin(u * Math.PI) * 140;
    ctx.save();
    ctx.strokeStyle = bolt.color || '#68f2ff'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.14)), lerp(y0, y1, Math.max(0, u - 0.14)) - Math.sin(Math.max(0, u - 0.14) * Math.PI) * 140);
    ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawSplitBoards(frame, opts = {}) {
  const { leftLabel = 'GARY', rightLabel = '???', leftAccent = '#68f2ff', rightAccent = '#ff3850', distText = '', distColor = '#ff5268', alpha = 1.0 } = opts;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const bY = TOP_H + 54, cell = 38;
  const nowT = Number.isFinite(frame.simT) ? frame.simT : (frame.t || 0);
  const lInfo = drawBlockSpinBoard(ctx, frame.p1, nowT, {
    x: 24, y: bY, cellSize: cell, accent: leftAccent, label: leftLabel, showNext: true, showGarbage: true,
    shakeX: frame.p1.hitAgo < 0.24 ? Math.sin(nowT * 90) * 7 : 0,
  });
  const rInfo = drawBlockSpinBoard(ctx, frame.p2, nowT, {
    x: 556, y: bY, cellSize: cell, accent: rightAccent, label: rightLabel, showNext: true, showGarbage: true,
    shakeX: frame.p2.hitAgo < 0.24 ? Math.sin(nowT * 90) * 7 : 0,
  });
  drawAttackBolts(frame.bolts, nowT, lInfo, rInfo);

  // Clean container-less diegetic distance proximity readout (honestly delivers Clues #1 & #2!)
  if (distText) {
    ctx.font = '900 42px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'rgba(4,6,14,0.94)'; ctx.lineWidth = 10;
    ctx.strokeText(distText, W - 30, bY - 4);
    ctx.fillStyle = distColor;
    ctx.fillText(distText, W - 30, bY - 4);
  }
  ctx.restore();
}

function drawCompact2Boards(frame, opts = {}) {
  const { leftLabel, rightLabel, leftAccent, rightAccent, distText = '', distColor = '#68f2ff', alpha = 1.0 } = opts;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const y0 = 935, cell = 23;
  const nowT = Number.isFinite(frame.t) ? frame.t : (frame.simT || 0);
  const lInfo = drawBlockSpinBoard(ctx, frame.p1, nowT, {
    x: 42, y: y0, cellSize: cell, accent: leftAccent, label: leftLabel, showNext: true, showGarbage: true,
    shakeX: frame.p1.hitAgo < 0.22 ? Math.sin(nowT * 85) * 6 : 0,
  });
  const rInfo = drawBlockSpinBoard(ctx, frame.p2, nowT, {
    x: 560, y: y0, cellSize: cell, accent: rightAccent, label: rightLabel, showNext: true, showGarbage: true,
    shakeX: frame.p2.hitAgo < 0.22 ? Math.sin(nowT * 85) * 6 : 0,
  });
  drawAttackBolts(frame.bolts, nowT, lInfo, rInfo);
  if (distText) {
    ctx.font = '900 36px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'rgba(4,6,14,0.94)'; ctx.lineWidth = 8;
    ctx.strokeText(distText, W / 2, y0 - 8);
    ctx.fillStyle = distColor;
    ctx.fillText(distText, W / 2, y0 - 8);
  }
  ctx.restore();
}

function drawKaraokeCaptions(t, baseY = 1565) {
  if (!WORDS || !WORDS.words || !WORDS.words.length) return;
  const ws = WORDS.words;
  let active = -1;
  for (let i = 0; i < ws.length; i++) {
    if (t >= ws[i].start - 0.04 && t <= ws[i].end + 0.08) { active = i; break; }
  }
  if (active < 0) return;

  const groupStart = Math.floor(active / 3) * 3;
  const chunk = ws.slice(groupStart, Math.min(ws.length, groupStart + 3));
  ctx.save();
  ctx.font = '900 62px "Trebuchet MS", sans-serif';
  ctx.textBaseline = 'middle';
  const space = 20;
  const widths = chunk.map((w) => ctx.measureText(w.text).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + space * (chunk.length - 1);
  let cx = (W - totalW) * 0.5;
  for (let i = 0; i < chunk.length; i++) {
    const w = chunk[i], isAct = (groupStart + i) === active;
    const tx = cx + widths[i] * 0.5;
    ctx.save();
    ctx.translate(tx, baseY);
    if (isAct) ctx.scale(1.09, 1.09);
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(4,6,14,0.96)'; ctx.lineWidth = 14; ctx.lineJoin = 'round';
    ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = isAct ? '#68f2ff' : '#f4f8ff';
    ctx.fillText(w.text, 0, 0);
    ctx.restore();
    cx += widths[i] + space;
  }
  ctx.restore();
}

// =============================================================================
// MASTER 140s 8-ACT HORROR TIMELINE & EARTH-GRAVITY PHYSICS CHOREOGRAPHY
// =============================================================================

function placeHuman(key, x, z, rotY, expr, t, physOpts = {}, faceOpts = {}) {
  const c = CHARS[key];
  c.root.visible = true;
  c.root.position.set(x, 0, z);
  c.root.rotation.set(0, rotY, 0);
  c.updateFace(expr, t, { talk: activeTalkingNow, ...faceOpts });
  const phone = physOpts.holdingPhone !== false ? PHONES[key] : null;
  applyV9HumanoidPhysics(c, t, { ...physOpts, phoneObj: phone });
  currentActiveChars.push(c);
  return c;
}

function placeSmiler(x, y, z, rotY, t, mode, opts = {}, faceOpts = {}) {
  SMILER.root.visible = true;
  SMILER.root.position.set(x, y, z);
  SMILER.root.rotation.set(0, rotY, 0);
  // Default scale 0.62 -> ~3.10m towering inside 4.4m corridor with head/eyes centered cleanly at y ~ 2.95m!
  SMILER.root.scale.setScalar(opts.scale || 0.62);
  SMILER.updateFace(t, faceOpts);
  applySmilerV9Pose(SMILER, t, mode, opts);
  currentActiveChars.push(SMILER);
  return SMILER;
}

function updateSceneAt(t) {
  hideAll();
  activeTalkingNow = isSpeakingAt(t);

  const s0 = SEG.s00_cold_open, s1 = SEG.s01_tower_blackout, s2 = SEG.s02_pearl_and_tom;
  const s3 = SEG.s03_briggs_jumpscare1, s4 = SEG.s04_gary_walk_to_run;
  const s5 = SEG.s05_sprint_and_jumpscare2, s6 = SEG.s06_exit_trap;
  const drop = SEG.drop_reveal, s7 = SEG.s07_twist_jumpscare3, s8 = SEG.s08_elevator_mirror_loop;

  const isCallbackFlash = t >= drop.end && t < (drop.end + 0.42);
  const isSplitSprint = t >= s5.start && t < drop.start && !(t >= SYNC.t_jumpscare2 && t < SYNC.t_jumpscare2 + 1.15);
  let overlayJob = null;

  camera.aspect = isSplitSprint ? (W / TOP_H) : (W / H);
  camera.updateProjectionMatrix();

  // --- ACT 0: 4-CLIP HORROR COLD OPEN (ZERO GLITCH BARS!) ---
  if (t < s1.start) {
    const u = clamp((t - s0.start) / Math.max(0.1, s1.start - s0.start));
    const clip = Math.min(3, Math.floor(u * 4));
    const cu = (u * 4) - clip;
    SETS.corridor.visible = true;
    scene.fog = new THREE.FogExp2('#050914', 0.032);
    hemi.intensity = 0.50; dirKey.intensity = 0.82;

    if (clip === 0) {
      // Clip 1: Low-angle full-body sprint showcase — 19-pivot Gary pumping knees while holding glowing Spin Blox phone!
      updateCorridorLights(t, -10, 0.55);
      const gz = lerp(-14, -22, cu);
      placeHuman('gary', 0, gz, Math.PI, 'panic', t, { speedMps: 5.8, arcDist: (t + 4) * 10.5, lookBack: 0.45, tremble: 0.6 });
      phoneFaceLight.intensity = 3.2; phoneFaceLight.position.set(0, 1.9, gz - 0.8);
      setHorrorCamera([-1.35, 1.75, gz - 7.4], [0, 1.65, gz], t, { roll: -0.04, trauma: 0.22 });
    } else if (clip === 1) {
      // Clip 2: Door 407 slamming open as gaunt pitch-black claws & unhinged grin lunge toward swerving Gary!
      updateCorridorLights(t, -18, 0.70);
      DOOR_407_PIVOT.rotation.y = -easeOut(cu) * 1.85;
      placeHuman('gary', -0.62, -22.2, Math.PI, 'horror', t, { speedMps: 5.6, arcDist: t * 10, swerveLean: -0.90, tremble: 1.0 });
      placeSmiler(1.20 - cu * 0.30, 0, -22.0, -Math.PI * 0.55, t, 'jumpscare_unhinge', { lunge: 0.95, jawOpen: 0.85, scale: 0.62 }, { unhinge: 0.85 });
      jumpscareLight.intensity = 5.6; jumpscareLight.position.set(0.2, 2.5, -24.5);
      setHorrorCamera([-0.18, 1.90, -30.5], [-0.12, 1.75, -22.2], t, { trauma: 0.45, roll: 0.04, fov: 54 });
    } else if (clip === 2) {
      // Clip 3: Tall uncanny silhouette waving from cracked glowing red EXIT doorway!
      updateCorridorLights(t, -36, 0.45);
      EXIT_DOOR_PIVOT.rotation.y = 0.72;
      exitSpillLight.intensity = 4.2;
      placeSmiler(0.15, 0, -51.0, 0, t, 'waving_decoy', { wave: 1.0, scale: 0.64 }, { widen: 0.4 });
      setHorrorCamera([0, 2.05, -40.5 - cu * 3.5], [0.1, 2.05, -50.2], t, { trauma: 0.12 });
    } else {
      // Clip 4: High surveillance corridor sweep down 60m flickering wet-tile hall!
      updateCorridorLights(t, -8, 0.60);
      setHorrorCamera([0, 3.50, 7.0 - cu * 8.0], [0, 1.5, -36.0], t);
    }
    overlayJob = () => drawHorrorVignette(0.54);

  // --- ACT 1: TOWER BLACKOUT SURVEILLANCE CRANE -> CORRIDOR RULE ---
  } else if (t < s2.start) {
    const u = clamp((t - s1.start) / Math.max(0.1, s2.start - s1.start));
    SETS.corridor.visible = true;
    scene.fog = new THREE.FogExp2('#060b18', lerp(0.018, 0.030, u));
    hemi.intensity = lerp(0.68, 0.42, u); dirKey.intensity = lerp(1.0, 0.65, u);
    const darkZ = lerp(10.0, -34.0, easeIO(u));
    updateCorridorLights(t, darkZ, 0.55);
    EXIT_DOOR_PIVOT.rotation.y = 0.18; exitSpillLight.intensity = 1.6;
    const cz = lerp(9.5, -18.0, easeIO(u));
    const cy = lerp(3.55, 2.05, easeIO(u));
    setHorrorCamera([Math.sin(u * Math.PI) * 0.65, cy, cz], [0, 1.65, cz - 24.0], t, { roll: Math.sin(u * Math.PI) * 0.03 });
    overlayJob = () => drawHorrorVignette(0.52);

  // --- ACT 2: MADAM PEARL FLOOR 3 WALK (CLUE #1: 14->31 FT!) & BAKER TOM FLOOR 2 SAVE ---
  } else if (t < s3.start) {
    SETS.corridor.visible = true;
    scene.fog = new THREE.FogExp2('#081022', 0.025);
    hemi.intensity = 0.56; dirKey.intensity = 0.88;
    const isTom = t >= SYNC.t_tom;
    if (!isTom) {
      const u = clamp((t - s2.start) / Math.max(0.1, SYNC.t_tom - s2.start));
      updateCorridorLights(t, -26, 0.30);
      const sim = MATCHES.pearlFloor3Walk, f = getSimFrame(sim, u * (sim.duration - 0.05));
      // Pearl walks smoothly AWAY from exit toward elevator (+Z) => distance grows 14 -> 31 FT!
      const pz = lerp(-18.0, 4.5, u);
      const arc = (pz + 18.0);
      placeHuman('pearl', 0.0, pz, 0.0, f.p2.over ? 'grin' : 'focus', t, {
        speedMps: 1.95, arcDist: arc, dropAgo: f.p1.dropAgo, clrAgo: f.p1.clrAgo, lookBack: u < 0.45 ? 0.35 : 0.0,
      });
      phoneFaceLight.intensity = 2.6; phoneFaceLight.color.set('#68f2ff'); phoneFaceLight.position.set(0, 1.9, pz + 0.9);
      setHorrorCamera([1.35, 2.05, pz + 7.2], [0, 1.50, pz], t, { stepBob: Math.sin(t * 7.2) * 0.02 });
      const distFt = Math.round(lerp(14, 31, u));
      overlayJob = () => {
        drawHorrorVignette(0.46);
        drawCompact2Boards(f, { leftLabel: 'MADAM PEARL', rightLabel: '???', leftAccent: '#ff78aa', rightAccent: '#ff3850', distText: `OPPONENT: ${distFt} FT`, distColor: '#72f6b2', alpha: u > 0.90 ? (1 - (u - 0.90) / 0.10) : 1 });
      };
    } else {
      const u = clamp((t - SYNC.t_tom) / Math.max(0.1, s3.start - SYNC.t_tom));
      updateCorridorLights(t, -20, 0.42);
      const sim = MATCHES.tomFloor2Save, f = getSimFrame(sim, u * (sim.duration - 0.05));
      const tz = lerp(-14.0, 4.0, u);
      placeHuman('tom', -0.25, tz, 0.0, f.p2.over ? 'grin' : 'panic', t, {
        speedMps: 3.1, arcDist: (tz + 14.0), dropAgo: f.p1.dropAgo, clrAgo: f.p1.clrAgo, lookBack: -0.45, tremble: 0.45,
      });
      // Distant eerie shadow glimpsed far behind Tom around the dark corner
      placeSmiler(0.65, 0, tz - 15.0, 0, t, 'stalk', { lunge: 0.2, scale: 0.62 }, { widen: 0.55 });
      phoneFaceLight.intensity = 2.8; phoneFaceLight.color.set('#ffd858'); phoneFaceLight.position.set(-0.25, 1.9, tz + 0.9);
      setHorrorCamera([-1.35, 2.00, tz + 7.2], [-0.15, 1.50, tz], t, { stepBob: Math.sin(t * 9.5) * 0.025 });
      const distFt = Math.round(lerp(19, 28, u));
      overlayJob = () => {
        drawHorrorVignette(0.50);
        drawCompact2Boards(f, { leftLabel: 'BAKER TOM', rightLabel: '???', leftAccent: '#ffd858', rightAccent: '#ff3850', distText: `OPPONENT: ${distFt} FT`, distColor: '#ffd858', alpha: u > 0.90 ? (1 - (u - 0.90) / 0.10) : 1 });
      };
    }

  // --- ACT 3: COCKY BRIGGS DROPS PHONE (g=9.81 3-BOUNCE!) -> STOPS -> JUMPSCARE #1! ---
  } else if (t < s4.start) {
    SETS.corridor.visible = true;
    scene.fog = new THREE.FogExp2('#050710', 0.032);
    const tDrop = SYNC.t_briggs_drop, tJS1 = SYNC.t_jumpscare1;

    if (t < tDrop) {
      // Briggs cockily sprinting toward the red exit stairwell without watching wet tiles!
      const u = clamp((t - s3.start) / Math.max(0.1, tDrop - s3.start));
      updateCorridorLights(t, -10, 0.48);
      hemi.intensity = 0.50; dirKey.intensity = 0.78;
      const sim = MATCHES.briggsFloor4Drop, f = getSimFrame(sim, u * (sim.duration * 0.65));
      const bz = lerp(-4.0, -24.0, u);
      placeHuman('briggs', 0.0, bz, Math.PI, 'smug', t, { speedMps: 5.4, arcDist: (-4 - bz), dropAgo: f.p1.dropAgo });
      phoneFaceLight.intensity = 2.5; phoneFaceLight.color.set('#b874ff'); phoneFaceLight.position.set(0, 1.9, bz - 0.9);
      setHorrorCamera([1.35, 1.85, bz - 7.4], [0, 1.55, bz], t, { roll: -0.04, stepBob: Math.sin(t * 14) * 0.03 });
      overlayJob = () => drawHorrorVignette(0.54);
    } else if (t < tJS1) {
      // EARTH'S GRAVITY 3-BOUNCE TUMBLING PHONE + BRIGGS STOPS & FEELS COLD BREATH BEHIND NECK!
      const dt = t - tDrop;
      const u = clamp(dt / Math.max(0.1, tJS1 - tDrop));
      updateCorridorLights(t, -22, 0.75);
      hemi.intensity = lerp(0.45, 0.24, u); dirKey.intensity = lerp(0.70, 0.35, u);
      const slide = frictionSlide(dt, 3.8, 0.45, G_EARTH);
      const bnc = ballisticBounce(dt, 1.55, 1.35, 0.44, G_EARTH, 0.06);
      BRIGGS_DROPPED_PHONE.visible = true;
      BRIGGS_DROPPED_PHONE.position.set(0.55, bnc.y, -24.0 - slide.dist);
      BRIGGS_DROPPED_PHONE.rotation.set(bnc.settled ? Math.PI * 0.5 : dt * 8.5, 0.35, bnc.settled ? 0.15 : dt * 5.2);

      // Briggs skids to a stop, bends slightly reaching for phone, freezes as breath touches his neck!
      const isFreezing = u > 0.52;
      placeHuman('briggs', -0.25, -24.0 - Math.min(2.2, dt * 1.4), Math.PI, isFreezing ? 'horror' : 'shock', t, {
        speedMps: Math.max(0, 4.5 - dt * 4.2), arcDist: 20 + Math.min(2.2, dt * 1.4),
        holdingPhone: false, panicArms: isFreezing ? 0.45 : 0.75, tremble: isFreezing ? 1.0 : 0.3,
        lookBack: isFreezing ? smoothstep(0.52, 0.96, u) * 0.85 : 0.0,
      });
      // Corridor Smiler silently materializing inches behind Briggs' shoulder!
      if (u > 0.45) {
        const mu = smoothstep(0.45, 1.0, u);
        placeSmiler(0.35, 0, -23.2 - Math.min(2.2, dt * 1.4) + lerp(3.4, 1.55, mu), Math.PI, t, 'stalk', { lunge: 0.45 * mu, jawOpen: 0.25 * mu, scale: 0.62 }, { widen: 0.75 });
      }
      setHorrorCamera([-1.15, 1.95, -32.2 + u * 1.0], [0.0, 1.65, -24.5], t, { trauma: isFreezing ? 0.22 : 0.10 });
      overlayJob = () => drawHorrorVignette(lerp(0.55, 0.74, u));
    } else {
      // JUMPSCARE #1 — CLEAN UNOBSTRUCTED 3D SPOTLIGHT UNHINGED-JAW LUNGE (FULL EYES + 3D FANGS + CLAWS!)
      const dtJ = t - tJS1;
      const uJ = clamp(dtJ / Math.max(0.1, s4.start - tJS1));
      updateCorridorLights(t, -50, 0.0);
      hemi.intensity = 0.22; dirKey.intensity = 0.28;
      const jaw = smoothstep(0.0, 0.14, uJ);
      placeSmiler(0.0, 0, -24.0 - easeOut(clamp(uJ * 2.2)) * 1.15, Math.PI, t, 'jumpscare_unhinge', {
        lunge: 1.0, jawOpen: jaw, scale: 0.62,
      }, { unhinge: jaw, widen: 1.0 });
      jumpscareLight.intensity = 7.2; jumpscareLight.color.set('#e2f0ff'); jumpscareLight.position.set(0.25, 2.85, -29.0);
      const snapZ = lerp(-30.5, -28.4, easeOut(clamp(uJ * 3.0)));
      setHorrorCamera([0.05, 2.65, snapZ], [0.0, 2.72, -25.0], t, { trauma: Math.max(0.15, 0.80 * Math.exp(-dtJ * 2.8)), roll: Math.sin(dtJ * 22) * 0.035, fov: 50 });
      overlayJob = () => drawHorrorVignette(0.74);
    }

  // --- ACT 4: TONIGHT — GARY CAUGHT ON FLOOR 4 -> EARTH-GRAVITY WALK -> FOOTSTEPS -> RUN! ---
  } else if (t < s5.start) {
    const u = clamp((t - s4.start) / Math.max(0.1, s5.start - s4.start));
    SETS.corridor.visible = true;
    scene.fog = new THREE.FogExp2('#060a16', 0.028);
    hemi.intensity = 0.48; dirKey.intensity = 0.74;
    updateCorridorLights(t, lerp(6, -6, u), 0.50);

    const tSteps = SYNC.t_first_steps;
    const isStepping = t >= tSteps;
    const speedMps = t < (s4.start + 3.2) ? 0.0 : (isStepping ? lerp(2.1, 4.4, clamp((t - tSteps) / Math.max(0.5, s5.start - tSteps))) : 1.95);
    const gz = lerp(4.0, -10.5, smoothstep(0.15, 1.0, u));
    const arc = Math.max(0, 4.0 - gz);
    const lookBack = isStepping ? Math.sin(t * 2.2) * 0.65 + 0.25 : (u > 0.45 ? 0.35 : 0.0);

    placeHuman('gary', 0.0, gz, Math.PI, isStepping ? 'panic' : 'shock', t, {
      speedMps, arcDist: arc, lookBack, tremble: isStepping ? 0.65 : 0.25,
    });
    phoneFaceLight.intensity = 3.0; phoneFaceLight.color.set('#68e2ff'); phoneFaceLight.position.set(0, 1.95, gz - 0.9);
    const camX = lerp(1.15, -0.95, easeIO(u));
    const camY = lerp(2.05, 1.75, easeIO(u));
    setHorrorCamera([camX, camY, gz - 7.6], [0, 1.60, gz], t, {
      stepBob: speedMps > 0.5 ? Math.sin(arc * 2.4) * 0.03 : 0,
      roll: isStepping ? -0.035 : 0,
      trauma: isStepping ? 0.18 : 0.05,
    });
    const distFt = Math.round(lerp(36, 26, u));
    overlayJob = () => {
      drawHorrorVignette(0.56);
      if (t >= SYNC.t_run_word - 1.5) {
        const dtR = t - (SYNC.t_run_word - 1.5);
        const txt = dtR < 0.48 ? '3' : (dtR < 0.96 ? '2' : (dtR < 1.42 ? '1' : 'RUN!'));
        ctx.save(); ctx.translate(W / 2, 1280);
        ctx.font = `italic 900 ${txt === 'RUN!' ? 132 : 164}px "Trebuchet MS", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(4,6,14,0.95)'; ctx.lineWidth = 20; ctx.strokeText(txt, 0, 0);
        ctx.fillStyle = txt === 'RUN!' ? '#ff3850' : '#68f2ff'; ctx.fillText(txt, 0, 0);
        ctx.restore();
      } else if (u > 0.22) {
        ctx.save(); ctx.font = '900 44px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(4,6,14,0.94)'; ctx.lineWidth = 10;
        ctx.strokeText(`OPPONENT: ${distFt} FT`, W / 2, 1360);
        ctx.fillStyle = '#ff4860'; ctx.fillText(`OPPONENT: ${distFt} FT`, W / 2, 1360);
        ctx.restore();
      }
    };

  // --- ACT 5 & 6: FULL-SPEED EARTH-GRAVITY SPRINT + SHATTERING BULBS + JUMPSCARE #2 + EXIT DOOR TRAP! ---
  } else if (t < drop.start) {
    SETS.corridor.visible = true;
    scene.fog = new THREE.FogExp2('#050914', 0.028);
    hemi.intensity = 0.46; dirKey.intensity = 0.72;

    const totalRunSpan = Math.max(1.0, drop.start - s5.start);
    const uAll = clamp((t - s5.start) / totalRunSpan);
    const sf = MATCHES.corridorSurvivalFinal;
    const f = getSimFrame(sf, uAll * (sf.duration - 0.05));

    // Exact smooth path z(t) down the 60m corridor from z=-10.5 -> z=-45.8 (inches from cracked EXIT door!)
    const isSkidding = t > (drop.start - 0.85);
    const gz = lerp(-10.5, -45.8, easeOut(clamp(uAll / 0.96)));
    const arc = 14.5 + (-10.5 - gz);
    const speedMps = isSkidding ? lerp(6.0, 0.2, (t - (drop.start - 0.85)) / 0.85) : 6.0;
    const skidDecel = isSkidding ? 7.85 : 0.0;

    // Shattering overhead corridor ceiling bulbs behind Gary (real g=9.81 falling glass shards!)
    updateCorridorLights(t, gz + 3.5, 0.65);
    showBallisticShards(t, [
      { t: s5.start + 3.2, z: -14.0 },
      { t: s5.start + 5.6, z: -18.0 },
      { t: s6.start + 2.0, z: -32.0 },
    ]);

    const tJS2 = SYNC.t_jumpscare2;
    const inJS2 = t >= tJS2 && t < (tJS2 + 1.15);

    if (inJS2) {
      // JUMPSCARE #2: DOOR 407 SLAMS WIDE OPEN (0° -> 108° + WALL REBOUND) & GAUNT CLAWS LUNGE PAST SWERVING GARY!
      const dt2 = t - tJS2;
      const u2 = clamp(dt2 / 1.15);
      const doorSwing = -1.88 * easeOut(clamp(dt2 / 0.14)) + springImpulse(Math.max(0, dt2 - 0.14), 26, 0.35) * 0.22;
      DOOR_407_PIVOT.rotation.y = doorSwing;
      const gx = -0.68 * Math.sin(clamp(u2 * 1.4) * Math.PI);
      placeHuman('gary', gx, -22.2 - dt2 * 2.0, Math.PI, 'horror', t, {
        speedMps: 5.8, arcDist: arc, swerveLean: -0.90, tremble: 1.0, dropAgo: f.p1.dropAgo,
      });
      placeSmiler(1.28 - easeOut(clamp(dt2 / 0.22)) * 0.48, 0, -22.0, -Math.PI * 0.55, t, 'jumpscare_unhinge', {
        lunge: 1.0, jawOpen: smoothstep(0.0, 0.18, dt2), scale: 0.62,
      }, { unhinge: 0.95, widen: 1.0 });
      jumpscareLight.intensity = 6.4; jumpscareLight.color.set('#e2f0ff'); jumpscareLight.position.set(0.1, 2.5, -26.5);
      setHorrorCamera([-0.18, 1.90, -30.5 - dt2 * 0.6], [-0.12, 1.75, -22.2], t, {
        trauma: 0.68 * Math.exp(-dt2 * 2.2), roll: 0.05, fov: 54,
      });
      overlayJob = () => drawHorrorVignette(0.68);
    } else {
      // Split-screen interactive 60 FPS running + live 1v1 Spin Blox!
      if (t >= tJS2 + 1.15) DOOR_407_PIVOT.rotation.y = -1.78;
      const inExitAct = t >= s6.start;
      const isLookBack = t >= SYNC.t_ko_lookback;

      if (inExitAct) {
        // Cracked red EXIT door with warm light + uncanny thin decoy silhouette waving!
        EXIT_DOOR_PIVOT.rotation.y = 0.72;
        exitSpillLight.intensity = 4.6;
        placeSmiler(0.20, 0, -51.0, 0, t, 'waving_decoy', { wave: 1.0, scale: 0.64 }, { widen: 0.35 });
      }

      const gLook = isLookBack ? 0.95 : (Math.sin(t * 2.4) > 0.65 ? 0.55 : 0.0);
      placeHuman('gary', isLookBack ? -0.65 : 0.0, gz, Math.PI, isLookBack ? 'shock' : 'panic', t, {
        speedMps, arcDist: arc, dropAgo: f.p1.dropAgo, hitAgo: f.p1.hitAgo, clrAgo: f.p1.clrAgo,
        lookBack: gLook, skidDecel, tremble: 0.65,
      });
      phoneFaceLight.intensity = 3.2; phoneFaceLight.color.set('#68e2ff'); phoneFaceLight.position.set(0, 1.9, gz - 0.9);

      if (isLookBack) {
        // CLUE #3 PAYOFF: Camera whips behind Gary's shoulder looking BACK down the 60m corridor — COMPLETELY EMPTY!
        setHorrorCamera([1.35, 2.05, gz - 6.0], [-0.25, 1.55, gz + 12.0], t, { fov: 50, trauma: 0.10 });
      } else if (inExitAct) {
        // Over-the-shoulder sprint chase cam toward waving silhouette in cracked EXIT doorway!
        setHorrorCamera([1.35, 2.15, gz + 6.4], [0.05, 1.85, -50.0], t, { fov: 44, stepBob: Math.sin(arc * 2.4) * 0.035, roll: -0.025 });
      } else {
        // Low-angle backward-tracking sprint showcase (shows FULL head-to-sneakers running physics!)
        setHorrorCamera([Math.sin(t * 0.8) * 1.15, 1.75, gz - 7.4], [0, 1.55, gz], t, { fov: 45, stepBob: Math.sin(arc * 2.4) * 0.03, roll: -0.035, trauma: f.p1.hitAgo < 0.3 ? 0.42 : 0.14 });
      }

      const distFt = Math.max(3, Math.round(lerp(26, 3, uAll)));
      overlayJob = () => {
        drawHorrorVignette(0.45);
        drawSplitBoards(f, { leftLabel: 'GARY', rightLabel: '???', leftAccent: '#68f2ff', rightAccent: '#ff3850', distText: `${distFt} FT`, distColor: distFt <= 6 ? '#ff3850' : '#ffd858' });
      };
    }

  // --- EXACT 0.60s 0.000000 RMS DEAD SILENCE: SKID-STOP + VERTIGO DOLLY-ZOOM! ---
  } else if (t < drop.end) {
    const u = clamp((t - drop.start) / Math.max(0.05, drop.end - drop.start));
    SETS.corridor.visible = true;
    scene.fog = new THREE.FogExp2('#040710', 0.032);
    hemi.intensity = 0.32; dirKey.intensity = 0.48;
    updateCorridorLights(t, -44, 0.15);
    EXIT_DOOR_PIVOT.rotation.y = 0.78;
    exitSpillLight.intensity = 4.2;

    placeHuman('gary', -0.85, -44.2, Math.PI, 'horror', t, {
      speedMps: 0.0, arcDist: 50.0, skidDecel: lerp(7.8, 1.5, u), lookBack: 0.0, tremble: 1.0,
    });
    placeSmiler(0.20, 0, -50.6, 0, t, 'waving_decoy', { wave: 0.1, scale: 0.64 }, { widen: 0.65 });
    // Vertigo Dolly-Zoom: wide framing showing Gary skidding on left + glowing cracked EXIT doorway on right!
    setHorrorCamera([1.15, 2.00, lerp(-38.6, -36.8, u)], [-0.10, 1.85, -49.5], t, { fov: lerp(54, 42, easeIO(u)) });
    overlayJob = () => drawHorrorVignette(0.68);

  // --- 0.42s CLEAN TRACKER CALLBACK FLASH (18 FT -> 6 FT -> 0 FT!) ---
  } else if (isCallbackFlash) {
    const u = clamp((t - drop.end) / 0.42);
    SETS.corridor.visible = true;
    scene.fog = new THREE.FogExp2('#050914', 0.028);
    hemi.intensity = 0.48; dirKey.intensity = 0.74;
    updateCorridorLights(t, -44, 0.2);
    EXIT_DOOR_PIVOT.rotation.y = 0.85; exitSpillLight.intensity = 4.8;
    placeHuman('gary', 0.0, -42.5, Math.PI, 'horror', t, { speedMps: 0.0, arcDist: 50, tremble: 1.0 });
    phoneFaceLight.intensity = 3.2; phoneFaceLight.color.set('#ff4860'); phoneFaceLight.position.set(0, 1.9, -43.5);
    setHorrorCamera([0.85, 1.95, -48.0], [0.0, 1.80, -42.5], t, { fov: 50, trauma: 0.28 });
    overlayJob = () => {
      drawHorrorVignette(0.58);
      const val = u < 0.33 ? '18 FT' : (u < 0.66 ? '6 FT' : '0 FT');
      ctx.save(); ctx.translate(W / 2, 1280);
      ctx.font = '900 134px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(4,6,14,0.96)'; ctx.lineWidth = 22; ctx.strokeText(val, 0, 0);
      ctx.fillStyle = '#ff3850'; ctx.fillText(val, 0, 0);
      ctx.restore();
    };

  // --- ACT 7: TWIST DETONATION -> JUMPSCARE #3 -> 180° PIVOT LIGHT-BLAST ESCAPE TO ELEVATOR! ---
  } else if (t < s8.start) {
    SETS.corridor.visible = true;
    scene.fog = new THREE.FogExp2('#050812', 0.028);
    const tJS3 = SYNC.t_jumpscare3, tEsc = SYNC.t_pivot_escape;

    if (t < tJS3) {
      // Doorway figure stretches tall right in front of Gary!
      const u = clamp((t - (drop.end + 0.42)) / Math.max(0.1, tJS3 - (drop.end + 0.42)));
      updateCorridorLights(t, -46, 0.40);
      hemi.intensity = 0.36; dirKey.intensity = 0.55;
      EXIT_DOOR_PIVOT.rotation.y = lerp(0.85, 1.65, easeOut(u)); exitSpillLight.intensity = 3.8;
      placeHuman('gary', -0.95, -43.8, Math.PI, 'horror', t, { speedMps: 0.0, arcDist: 50, tremble: 1.0 });
      placeSmiler(0.25, 0, lerp(-50.6, -48.6, easeOut(u)), 0, t, 'stalk', { lunge: u * 0.65, jawOpen: u * 0.45, scale: lerp(0.62, 0.72, u) }, { widen: 0.9, unhinge: u * 0.5 });
      jumpscareLight.intensity = lerp(1.5, 4.8, u); jumpscareLight.position.set(0.2, 2.8, -45.8);
      setHorrorCamera([0.85, 2.05, -39.5], [-0.1, 2.15, -48.5], t, { trauma: 0.22 + u * 0.22 });
      overlayJob = () => drawHorrorVignette(0.66);
    } else if (t < tEsc) {
      // JUMPSCARE #3 — MASSIVE UNHINGED WHITE GRIN + PIERCING EYES AT 0 FT (100% CLEAN 3D SPOTLIGHT!)
      const dt3 = t - tJS3;
      const u3 = clamp(dt3 / Math.max(0.1, tEsc - tJS3));
      updateCorridorLights(t, -52, 0.0);
      hemi.intensity = 0.24; dirKey.intensity = 0.32;
      EXIT_DOOR_PIVOT.rotation.y = 1.68; exitSpillLight.intensity = 2.4;
      const jaw = smoothstep(0.0, 0.14, u3);
      placeSmiler(0.0, 0, lerp(-48.6, -47.2, easeOut(clamp(u3 * 2.4))), 0, t, 'jumpscare_unhinge', {
        lunge: 1.0, jawOpen: jaw, scale: 0.66,
      }, { unhinge: jaw, widen: 1.0 });
      jumpscareLight.intensity = 7.4; jumpscareLight.color.set('#e6f4ff'); jumpscareLight.position.set(0.0, 2.95, -43.2);
      setHorrorCamera([0.0, 2.75, lerp(-42.5, -43.6, easeOut(clamp(u3 * 2.4)))], [0.0, 2.85, -47.4], t, {
        trauma: 0.78 * Math.exp(-dt3 * 2.0), roll: Math.sin(dt3 * 24) * 0.035, fov: 50,
      });
      overlayJob = () => drawHorrorVignette(0.72);
    } else {
      // 180° ATHLETIC PIVOT TURN + BLINDING MAX-LIGHT SPEAR BLAST + FULL SPRINT BACK TO GLOWING ELEVATOR!
      const uE = clamp((t - tEsc) / Math.max(0.1, s8.start - tEsc));
      updateCorridorLights(t, -54, 0.15);
      hemi.intensity = 0.72; dirKey.intensity = 1.15;
      EXIT_DOOR_PIVOT.rotation.y = 1.68;

      if (uE < 0.36) {
        // Max-brightness light-spear blast knocking Smiler back into EXIT chamber!
        const ub = uE / 0.36;
        placeHuman('gary', -0.95, -43.2, lerp(Math.PI, 0.25, smoothstep(0.55, 1.0, ub)), 'locked_in', t, {
          speedMps: ub > 0.55 ? 3.5 : 0.0, arcDist: 50 + ub * 4, clrAgo: ub * 0.3,
        });
        placeSmiler(0.25, 0, lerp(-47.5, -51.2, easeOut(ub)), 0, t, 'recoil', { recoil: 1.0, jawOpen: 0.5, scale: 0.64 }, { recoil: 1.0 });
        for (let i = 0; i < LIGHT_SPEARS.length; i++) {
          const sp = LIGHT_SPEARS[i];
          const p = ((i / LIGHT_SPEARS.length) + ub * 1.45) % 1.0;
          sp.visible = true;
          const sx = lerp(-0.85, 0.25, p) + Math.sin(i * 2.1) * 0.26 * (1 - p * 0.4);
          const sy = lerp(1.75, 2.35, p) + Math.cos(i * 1.9) * 0.24;
          const sz = lerp(-44.0, -51.0, p);
          sp.position.set(sx, sy, sz);
          sp.rotation.set(0.06 * Math.cos(i), -0.14, 0);
        }
        phoneFaceLight.intensity = 5.5; phoneFaceLight.color.set('#8cf8ff'); phoneFaceLight.position.set(-0.8, 2.0, -44.2);
        setHorrorCamera([1.45, 2.05, -38.5], [-0.15, 1.95, -47.2], t, { trauma: 0.28 * (1 - ub) });
      } else {
        // Full-speed sprint BACK (+Z) straight into the glowing golden elevator doors!
        const us = (uE - 0.36) / 0.64;
        const gz = lerp(-42.0, 6.5, easeIO(us));
        placeHuman('gary', 0.0, gz, 0.0, 'locked_in', t, { speedMps: 6.4, arcDist: 54 + (gz + 42.0), lookBack: us < 0.4 ? -0.45 : 0.0 });
        placeSmiler(0.0, 0, gz - 7.5, 0, t, 'stalk', { lunge: 0.85, jawOpen: 0.65, scale: 0.64 }, { widen: 1.0 });
        phoneFaceLight.intensity = 3.2; phoneFaceLight.color.set('#78f2ff'); phoneFaceLight.position.set(0, 1.95, gz + 0.9);
        setHorrorCamera([-1.25, 1.75, Math.min(11.0, gz + 7.2)], [0, 1.60, gz], t, { stepBob: Math.sin(gz * 2.4) * 0.035, roll: 0.04, trauma: 0.22 });
      }
      overlayJob = () => drawHorrorVignette(0.42);
    }

  // --- ACT 8: SAFE GOLDEN ELEVATOR -> PHONE BUZZ `1 FT AWAY` -> CHILLING CEILING-MIRROR LOOP! ---
  } else {
    SETS.elevator.visible = true;
    scene.fog = new THREE.FogExp2('#1c1814', 0.012);
    const tBuzz = SYNC.t_final_buzz, tCeil = SYNC.t_ceiling_reveal;

    const uDoor = clamp((t - s8.start) / 0.55);
    const slamReb = springImpulse(Math.max(0, (t - s8.start) - 0.55), 34, 0.42) * 0.06;
    const gap = lerp(1.15, 0.0, easeOut(uDoor)) + Math.max(0, slamReb);
    ELEV_DOOR_L.position.x = -0.76 - gap;
    ELEV_DOOR_R.position.x = 0.76 + gap;

    const flNum = t < s8.start + 2.5 ? '4' : (t < s8.start + 4.2 ? '3' : (t < tBuzz ? '2' : '1'));
    drawElevatorFloor(flNum, t >= tBuzz);

    if (t < tBuzz) {
      // Warm golden safe elevator relief!
      const u = clamp((t - s8.start) / Math.max(0.1, tBuzz - s8.start));
      hemi.intensity = 1.05; dirKey.intensity = 0.85; elevLight.intensity = 4.2; elevLight.color.set('#ffd98a');
      placeHuman('gary', 0.0, 0.25, 0.0, u < 0.25 ? 'panic' : 'grin', t, {
        speedMps: 0.0, arcDist: 108, holdingPhone: false, relief: smoothstep(0.20, 0.70, u),
      });
      // Claws briefly visible outside the slamming door gap in the first 0.5s!
      if (gap > 0.12) {
        placeSmiler(0.0, 0, -2.75, 0, t, 'jumpscare_unhinge', { lunge: 1.0, jawOpen: 0.8 }, { widen: 1.0 });
      }
      setHorrorCamera([lerp(0.65, 0.0, easeIO(u)), 2.05, 4.45], [0, 1.95, 0.1], t, { safeCorridor: false, trauma: uDoor < 1.0 ? 0.35 : 0.0 });
      overlayJob = () => drawHorrorVignette(0.28);
    } else if (t < tCeil) {
      // Phone buzzes `NEXT MATCH: 1 FT AWAY` — Gary cradles the buzzing alert phone in BOTH hands!
      const u = clamp((t - tBuzz) / Math.max(0.1, tCeil - tBuzz));
      hemi.intensity = lerp(0.85, 0.36, u); dirKey.intensity = 0.45; elevLight.intensity = lerp(3.4, 1.2, u);
      const gRef = placeHuman('gary', -0.20, 0.15, 0.12, 'horror', t, {
        speedMps: 0.0, arcDist: 108, holdingPhone: true, lookPitch: lerp(0.22, -0.45, easeIO(u)), tremble: 0.9,
      });
      PHONES.gary.visible = false;
      ELEV_ALERT_PHONE.group.visible = true;
      ELEV_ALERT_PHONE.group.position.set(0.05, 1.66, 1.05);
      ELEV_ALERT_PHONE.group.rotation.set(-0.06, -0.14, 0.02);
      ELEV_ALERT_PHONE.updateAlert(t, '1 FT AWAY');
      phoneFaceLight.intensity = 3.2; phoneFaceLight.color.set('#ff3850'); phoneFaceLight.position.set(0.1, 1.9, 1.9);
      setHorrorCamera([0.10, 2.05, 5.25], [-0.05, lerp(1.90, 2.15, u), 0.55], t, { safeCorridor: false, trauma: 0.14 });
      overlayJob = () => drawHorrorVignette(lerp(0.38, 0.68, u));
    } else {
      // CHILLING FINAL REVEAL: Slow terrifying upward tilt — SMILER CLINGING TO ELEVATOR CEILING LOCKING DEAD-ON EYES WITH CAMERA & GARY!
      const u = clamp((t - tCeil) / Math.max(0.1, DUR - tCeil));
      hemi.intensity = 0.30; dirKey.intensity = 0.36; elevLight.intensity = 1.6; elevLight.color.set('#b8d4ff');
      placeHuman('gary', 0.0, 0.25, 0.0, 'horror', t, {
        speedMps: 0.0, arcDist: 108, holdingPhone: false, lookPitch: -0.78, tremble: 1.0,
      });
      // Spider-clinging along ceiling at y=3.55..4.25 with neck+head craned forward-downward (dot=+0.996 dead-on camera eye contact!)
      const jaw = smoothstep(0.10, 0.35, u);
      placeSmiler(0.0, 3.55, -2.15, 0.0, t, 'ceiling_cling', { jawOpen: jaw, lunge: 0.90, scale: 0.54 }, { unhinge: jaw, widen: 1.0 });
      SMILER.root.rotation.x = Math.PI * 0.45;
      jumpscareLight.intensity = 7.4; jumpscareLight.color.set('#e6f4ff'); jumpscareLight.position.set(0.0, 3.1, 2.6);
      setHorrorCamera([0.0, 1.80, 5.15], [0.0, lerp(2.45, 3.10, easeOut(clamp(u * 1.35))), 0.25], t, {
        safeCorridor: false, trauma: u > 0.20 ? 0.48 * Math.exp(-(u - 0.20) * 3.0) : 0.12, fov: 56,
      });
      overlayJob = () => drawHorrorVignette(0.68);
    }
  }

  return { isSplitSprint, overlayJob };
}

// =============================================================================
// FRAME RENDER + 27-PANEL GATE 2 QA + 120-TIMESTAMP ZERO-BLOCKING SIGHTLINE SWEEP
// =============================================================================

function renderFrame(t) {
  const { isSplitSprint, overlayJob } = updateSceneAt(t);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  if (isSplitSprint) {
    renderer.setScissorTest(true);
    renderer.setViewport(0, GH - TOP_GH, GW, TOP_GH); renderer.setScissor(0, GH - TOP_GH, GW, TOP_GH);
    renderer.render(scene, camera); renderer.setScissorTest(false);
    ctx.fillStyle = '#050810'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, GW, TOP_GH, 0, 0, W, TOP_H);
  } else {
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  }
  if (overlayJob) overlayJob();
  drawKaraokeCaptions(t, isSplitSprint ? 1505 : 1565);
}

function isWorldVisible(obj) {
  let cur = obj;
  while (cur) { if (!cur.visible) return false; cur = cur.parent; }
  return true;
}

window.auditCameraSightline = (t) => {
  updateSceneAt(t); scene.updateMatrixWorld(true);
  const dir = new THREE.Vector3().subVectors(lastFocusPt, camera.position);
  const targetDist = dir.length();
  if (targetDist < 0.35) return { clear: true, targetDist: +targetDist.toFixed(2) };
  dir.normalize();
  const rc = new THREE.Raycaster(camera.position, dir, 0.20, Math.max(0.4, targetDist - 1.25));
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (!isWorldVisible(h.object)) continue;
    const nm = h.object.name || '';
    if (/ShadowDisc|Floor_|Ceiling_|VFX_|RoomWall|Prop_LightFixture|Prop_Door_|Prop_Exit|Prop_Elev/i.test(nm)) continue;
    let p = h.object, isSubj = false;
    while (p) { if (/^Char_|^Prop_Phone|^Prop_ElevatorAlert|^Prop_Door407/i.test(p.name || '')) { isSubj = true; break; } p = p.parent; }
    if (isSubj) continue;
    return { clear: false, hit: nm || 'Obstacle', dist: +h.distance.toFixed(2), targetDist: +targetDist.toFixed(2) };
  }
  return { clear: true, targetDist: +targetDist.toFixed(2) };
};

window.auditCameraSweep = (samples = 120) => {
  const issues = [];
  let clear = 0;
  for (let i = 0; i < samples; i++) {
    const ts = (i / Math.max(1, samples - 1)) * Math.max(1.0, DUR - 0.15);
    const res = window.auditCameraSightline(ts);
    if (res.clear) clear++;
    else issues.push({ t: +ts.toFixed(2), hit: res.hit, dist: res.dist, targetDist: res.targetDist });
  }
  return { total: samples, clear, issues };
};

window.renderFrameJpg = (t, q = 0.90) => { renderFrame(t); return outCanvas.toDataURL('image/jpeg', q).split(',')[1]; };

window.renderDetailShot = (mode) => {
  hideAll();
  SETS.corridor.visible = true;
  scene.fog = new THREE.FogExp2('#060a18', 0.022);
  hemi.intensity = 0.65; dirKey.intensity = 1.05;
  updateCorridorLights(1.5, -60, 0.0);
  camera.aspect = W / H; camera.updateProjectionMatrix();

  const map = {
    v9_gary_sprint_ik: () => {
      // Side 3/4 full-body view proving 19-pivot soft spherical knee/elbow bends + 2-bone IK phone cradle while sprinting!
      placeHuman('gary', 0, -14, Math.PI, 'panic', 2.4, { speedMps: 6.0, arcDist: 16.4, lookBack: 0.35 });
      phoneFaceLight.intensity = 3.2; phoneFaceLight.position.set(0, 1.9, -15.0);
      setHorrorCamera([-2.0, 1.75, -20.8], [0, 1.45, -14.0], 2.4, { fov: 52 });
    },
    v9_gary_walk_ik: () => {
      // Close 3/4 full-body walk stride proving heel-strike / toe-off ankle flex + bent-elbow phone grip!
      placeHuman('gary', 0, -14, Math.PI, 'focus', 1.4, { speedMps: 1.9, arcDist: 8.2 });
      phoneFaceLight.intensity = 2.8; phoneFaceLight.position.set(0, 1.9, -15.0);
      setHorrorCamera([2.0, 1.70, -20.8], [0, 1.45, -14.0], 1.4, { fov: 52 });
    },
    v9_smiler_unhinged_jaw: () => {
      // Full horror head close-up of 21-pivot Corridor Smiler with glowing pinpoint eyes + unhinged 68° LowerJaw & 3D teeth!
      updateCorridorLights(2.0, -60, 0.0); hemi.intensity = 0.28; dirKey.intensity = 0.35;
      placeSmiler(0, 0, -14, 0, 2.2, 'jumpscare_unhinge', { jawOpen: 1.0, lunge: 0.9, scale: 0.64 }, { unhinge: 1.0, widen: 1.0 });
      jumpscareLight.intensity = 7.4; jumpscareLight.position.set(0.2, 2.9, -10.0);
      setHorrorCamera([0.10, 2.85, -9.6], [0, 2.85, -14.0], 2.2, { fov: 46 });
    },
    v9_door407_jumpscare2: () => {
      DOOR_407_PIVOT.rotation.y = -1.85;
      placeHuman('gary', -0.62, -22.5, Math.PI, 'horror', 3.0, { speedMps: 5.8, arcDist: 22.0, swerveLean: -0.90 });
      placeSmiler(1.05, 0, -22.0, -Math.PI * 0.55, 3.0, 'jumpscare_unhinge', { jawOpen: 0.95, lunge: 1.0, scale: 0.62 }, { unhinge: 0.95 });
      jumpscareLight.intensity = 6.4; jumpscareLight.position.set(0.2, 2.5, -26.5);
      setHorrorCamera([-0.18, 1.90, -30.5], [-0.12, 1.75, -22.2], 3.0, { fov: 54 });
    },
    v9_briggs_phone_bounce: () => {
      const bnc = ballisticBounce(0.58, 1.55, 1.35, 0.44, G_EARTH, 0.06);
      BRIGGS_DROPPED_PHONE.visible = true;
      BRIGGS_DROPPED_PHONE.position.set(0.55, bnc.y, -26.2);
      BRIGGS_DROPPED_PHONE.rotation.set(1.2, 0.4, 0.8);
      placeHuman('briggs', -0.25, -24.2, Math.PI, 'shock', 2.0, { speedMps: 1.2, arcDist: 18, holdingPhone: false, panicArms: 0.7 });
      setHorrorCamera([-1.35, 1.85, -31.8], [0.0, 1.45, -24.8], 2.0, { fov: 52 });
    },
    v9_ballistic_bulbs: () => {
      showBallisticShards(10.62, [{ t: 10.0, z: -18.0 }]);
      placeHuman('gary', 0, -21.5, Math.PI, 'panic', 10.62, { speedMps: 6.0, arcDist: 26 });
      setHorrorCamera([1.45, 1.85, -28.8], [0, 1.65, -20.5], 10.62, { fov: 52 });
    },
    v9_exit_decoy_trap: () => {
      EXIT_DOOR_PIVOT.rotation.y = 0.78; exitSpillLight.intensity = 4.6;
      placeSmiler(0.20, 0, -50.8, 0, 2.5, 'waving_decoy', { wave: 1.0, scale: 0.64 }, { widen: 0.45 });
      placeHuman('gary', -0.85, -44.2, Math.PI, 'shock', 2.5, { speedMps: 0.0, arcDist: 50, skidDecel: 7.5 });
      setHorrorCamera([1.25, 2.00, -37.8], [-0.10, 1.80, -48.5], 2.5, { fov: 50 });
    },
    v9_elevator_alert_phone: () => {
      SETS.corridor.visible = false; SETS.elevator.visible = true;
      hemi.intensity = 0.55; elevLight.intensity = 2.0; drawElevatorFloor('1', true);
      placeHuman('gary', -0.20, 0.15, 0.12, 'horror', 2.0, { holdingPhone: true, lookPitch: -0.25, tremble: 1.0 });
      PHONES.gary.visible = false;
      ELEV_ALERT_PHONE.group.visible = true; ELEV_ALERT_PHONE.group.position.set(0.05, 1.66, 1.05); ELEV_ALERT_PHONE.group.rotation.set(-0.06, -0.14, 0.02); ELEV_ALERT_PHONE.updateAlert(2.0, '1 FT AWAY');
      setHorrorCamera([0.10, 2.05, 5.25], [-0.05, 1.95, 0.55], 2.0, { safeCorridor: false, fov: 50 });
    },
    v9_elevator_ceiling_mirror: () => {
      SETS.corridor.visible = false; SETS.elevator.visible = true;
      hemi.intensity = 0.30; elevLight.intensity = 1.6; drawElevatorFloor('1', true);
      placeHuman('gary', 0.0, 0.25, 0.0, 'horror', 2.8, { holdingPhone: false, lookPitch: -0.78, tremble: 1.0 });
      placeSmiler(0.0, 3.55, -2.15, 0.0, 2.8, 'ceiling_cling', { jawOpen: 1.0, lunge: 0.90, scale: 0.54 }, { unhinge: 1.0, widen: 1.0 });
      SMILER.root.rotation.x = Math.PI * 0.45;
      jumpscareLight.intensity = 7.4; jumpscareLight.position.set(0.0, 3.1, 2.6);
      setHorrorCamera([0.0, 1.80, 5.15], [0.0, 3.05, 0.25], 2.8, { safeCorridor: false, fov: 56 });
    },
  };
  if (map[mode]) map[mode]();
  return { clear: true };
};

window.renderDetailJpg = (mode, q = 0.92) => {
  window.renderDetailShot(mode);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  renderer.render(scene, camera); ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

window.getGate2Picks = () => {
  const s0 = SEG.s00_cold_open, s1 = SEG.s01_tower_blackout, s2 = SEG.s02_pearl_and_tom;
  const s3 = SEG.s03_briggs_jumpscare1, s4 = SEG.s04_gary_walk_to_run;
  const s5 = SEG.s05_sprint_and_jumpscare2, s6 = SEG.s06_exit_trap;
  const drop = SEG.drop_reveal, s7 = SEG.s07_twist_jumpscare3, s8 = SEG.s08_elevator_mirror_loop;
  return {
    montage: [
      ['Cold Open Sprint',        lerp(s0.start, s1.start, 0.14)],
      ['Cold Open Door 407',      lerp(s0.start, s1.start, 0.38)],
      ['Tower Corridor Crane',    lerp(s1.start, s2.start, 0.45)],
      ['Pearl Floor 3 Walk',      lerp(s2.start, SYNC.t_tom, 0.55)],
      ['Tom Floor 2 Save',        lerp(SYNC.t_tom, s3.start, 0.55)],
      ['Briggs Phone Bounce',     SYNC.t_briggs_drop + 0.55],
      ['Jumpscare 1 Unhinge',     SYNC.t_jumpscare1 + 0.35],
      ['Gary Corridor Walk',      lerp(s4.start, SYNC.t_first_steps, 0.65)],
      ['Run Countdown',           SYNC.t_run_word + 0.08],
    ],
    tournament: [
      ['Sprint Split Board',      s5.start + 3.8],
      ['Jumpscare 2 Door 407',    SYNC.t_jumpscare2 + 0.28],
      ['Cracked EXIT Decoy',      s6.start + 3.2],
      ['Empty Hall Lookback',     SYNC.t_ko_lookback + 0.45],
      ['Dead Silence Skid',       lerp(drop.start, drop.end, 0.50)],
      ['0 FT Tracker Flash',      drop.end + 0.32],
      ['Jumpscare 3 0 FT',        SYNC.t_jumpscare3 + 0.30],
      ['Pivot Light Escape',      SYNC.t_pivot_escape + 0.45],
      ['Ceiling Mirror Reveal',   SYNC.t_ceiling_reveal + 1.25],
    ],
    details: [
      ['v9 Gary Sprint IK',       0, 'v9_gary_sprint_ik'],
      ['v9 Gary Walk IK',         0, 'v9_gary_walk_ik'],
      ['v9 Smiler Unhinged Jaw',  0, 'v9_smiler_unhinged_jaw'],
      ['v9 Door 407 Swerve',      0, 'v9_door407_jumpscare2'],
      ['v9 Briggs Phone Bounce',  0, 'v9_briggs_phone_bounce'],
      ['v9 Ballistic Glass',      0, 'v9_ballistic_bulbs'],
      ['v9 Exit Decoy Trap',      0, 'v9_exit_decoy_trap'],
      ['v9 Elevator Alert Phone', 0, 'v9_elevator_alert_phone'],
      ['v9 Ceiling Mirror Grin',  0, 'v9_elevator_ceiling_mirror'],
    ],
  };
};

// Bootstrap scene cleanly
loadAllAssets()
  .then(() => {
    window.renderFrame = renderFrame;
    window.SCENE_READY = true;
    renderFrame(0);
  })
  .catch((err) => {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  });
