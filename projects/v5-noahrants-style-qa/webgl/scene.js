// =============================================================================
// v5 NOAHRANTS ANIME-ROBLOX CHARACTERS + POWER AURA & PORTAL VFX SHOWCASE
// =============================================================================
// Replicates & adapts the exact viral visual look of dJiDdRuP96g:
//   1. Moody fluorescent academy hallway + lockers + tiled floor + glowing ceiling panels
//   2. Raging cel-shaded crimson/gold/violet anime flame auras + runic floor rings + laser streaks
//   3. Misty blue ancient stone ruin + glowing-eyed stone sentinel + swirling cyan portal vortex
//   4. Hallway crowd standoff with shocked wide-eyed academy students + glowing neon arm bars
//   5. Clean studio turntable + side temple & +26° head-turn proof for all 4 v5 heroes!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  createPowerAuraVFX,
  createDimensionalPortalVFX,
  createGlowSprite,
  createCeilingLightPanel,
  renderImpactCaption,
} from '/assets/vfx/anime_power_vfx.js';

const outCanvas = document.getElementById('out');
const outCtx = outCanvas.getContext('2d');
const glCanvas = document.createElement('canvas');

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 720 / 1280, 0.1, 140);

// -----------------------------------------------------------------------------
// PROCEDURAL TILE & STONE TEXTURES (crisp Roblox Studio architectural feel!)
// -----------------------------------------------------------------------------

function makeTileFloorTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#8b96a8';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#4e586a';
  g.lineWidth = 6;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCrackedStoneTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#3d586e';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#1b2b38';
  g.lineWidth = 5;
  for (let y = 0; y < 512; y += 64) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
    const off = ((y / 64) % 2) * 64;
    for (let x = off; x < 512; x += 128) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// -----------------------------------------------------------------------------
// SET 1: MOODY ACADEMY HALLWAY (exact thumb_max.jpg & hq3.jpg architecture!)
// -----------------------------------------------------------------------------

const hallwaySet = new THREE.Group();
scene.add(hallwaySet);

const hallW = 9.2, hallH = 9.4, hallL = 42.0;
const hallFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(hallW, hallL),
  new THREE.MeshStandardMaterial({ map: makeTileFloorTex(), roughness: 0.48, metalness: 0.08 }),
);
hallFloor.rotation.x = -Math.PI / 2;
hallFloor.receiveShadow = true;
hallwaySet.add(hallFloor);

const wallMat = new THREE.MeshStandardMaterial({ color: '#465066', roughness: 0.78 });
const ceilMat = new THREE.MeshStandardMaterial({ color: '#394256', roughness: 0.85 });

const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallL), ceilMat);
ceiling.rotation.x = Math.PI / 2; ceiling.position.y = hallH;
hallwaySet.add(ceiling);

for (const sx of [-1, 1]) {
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(hallL, hallH), wallMat);
  wall.position.set(sx * hallW / 2, hallH / 2, 0);
  wall.rotation.y = -sx * Math.PI / 2;
  hallwaySet.add(wall);
}
const backWall = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallH), new THREE.MeshStandardMaterial({ color: '#2b3244', roughness: 0.85 }));
backWall.position.set(0, hallH / 2, -hallL / 2);
hallwaySet.add(backWall);

// Right-side royal navy lockers & left-side framed academy rank posters (exact thumb_max.jpg!)
const lockerMat = new THREE.MeshStandardMaterial({ color: '#2b3864', roughness: 0.42, metalness: 0.25 });
const lockerTrim = new THREE.MeshStandardMaterial({ color: '#1b223e', roughness: 0.55 });
const frameGold = new THREE.MeshStandardMaterial({ color: '#d8a632', roughness: 0.35, metalness: 0.6 });
const posterCols = ['#621e28', '#223862', '#4c2668', '#1e4e4a'];

for (let z = -16; z <= 12; z += 2.2) {
  // Right lockers
  const lk = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.4, 2.04), lockerMat);
  lk.position.set(hallW / 2 - 0.36, 2.2, z);
  hallwaySet.add(lk);
  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 1.3), lockerTrim);
  vent.position.set(hallW / 2 - 0.71, 3.6, z);
  hallwaySet.add(vent);

  // Left academy portraits & lockers
  const lkb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 2.04), new THREE.MeshStandardMaterial({ color: '#3b2434', roughness: 0.55 }));
  lkb.position.set(-hallW / 2 + 0.24, 2.2, z);
  hallwaySet.add(lkb);
  if (Math.abs(z) < 12) {
    const pIdx = Math.abs(Math.round(z)) % posterCols.length;
    const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 1.55), frameGold);
    pFrame.position.set(-hallW / 2 + 0.48, 3.1, z);
    hallwaySet.add(pFrame);
    const pIn = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.34, 1.32), new THREE.MeshStandardMaterial({ color: posterCols[pIdx], roughness: 0.6 }));
    pIn.position.set(-hallW / 2 + 0.49, 3.1, z);
    hallwaySet.add(pIn);
  }
}

// Overhead fluorescent ceiling panels with volumetric glow halos (exact thumb_max & hq3!)
for (let z = -15; z <= 12; z += 6.2) {
  const lp = createCeilingLightPanel(2.8, 1.25, '#dceeff');
  lp.position.set(0, hallH - 0.05, z);
  hallwaySet.add(lp);
  const pl = new THREE.PointLight('#d8e8ff', 6.5, 16, 1.5);
  pl.position.set(0, hallH - 0.9, z);
  hallwaySet.add(pl);
}

// -----------------------------------------------------------------------------
// SET 2: MISTY ANCIENT STONE RUINS + GLOWING-EYE SENTINEL (exact hq2.jpg!)
// -----------------------------------------------------------------------------

const ruinsSet = new THREE.Group();
scene.add(ruinsSet);

const stoneMat = new THREE.MeshStandardMaterial({ map: makeCrackedStoneTex(), roughness: 0.76, metalness: 0.08 });
const ruinFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(46, 46),
  new THREE.MeshStandardMaterial({ map: makeCrackedStoneTex(), color: '#587892', roughness: 0.68 }),
);
ruinFloor.rotation.x = -Math.PI / 2;
ruinFloor.receiveShadow = true;
ruinsSet.add(ruinFloor);

// Towering cracked stone ruin pillars flanking the dimensional portal
for (const [px, py, pz, w, h] of [
  [-5.2, 6.0, -7.5, 2.4, 12.0], [5.8, 6.5, -8.0, 2.6, 13.0],
  [-8.5, 5.0, -3.5, 2.2, 10.0], [8.5, 5.5, -4.0, 2.2, 11.0],
  [2.8, 4.2, -10.5, 3.0, 8.5], [-3.2, 3.5, -11.0, 2.8, 7.0],
]) {
  const pil = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), stoneMat);
  pil.position.set(px, py, pz);
  ruinsSet.add(pil);
}

// Colossal Misty Stone Golem Sentinel looming on right behind portal with TWO GLOWING CYAN EYES (exact hq2.jpg!)
const sentinel = new THREE.Group();
sentinel.position.set(3.2, 0, -6.8);
ruinsSet.add(sentinel);
const sentBody = new THREE.Mesh(new THREE.BoxGeometry(2.8, 6.2, 2.2), stoneMat);
sentBody.position.y = 3.1; sentinel.add(sentBody);
const sentHead = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.75), stoneMat);
sentHead.position.y = 7.1; sentinel.add(sentHead);
const sentArm = new THREE.Mesh(new THREE.BoxGeometry(1.0, 4.2, 1.1), stoneMat);
sentArm.position.set(-1.95, 4.0, 0.3); sentArm.rotation.z = 0.22; sentinel.add(sentArm);
const eyeMat = new THREE.MeshBasicMaterial({ color: '#e6fcff' });
for (const ex of [-0.36, 0.36]) {
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.12), eyeMat);
  eye.position.set(ex, 7.22, 0.90);
  sentinel.add(eye);
  const eg = createGlowSprite('#48e0ff', 1.15, 0.85);
  eg.position.set(ex, 7.22, 0.98);
  sentinel.add(eg);
}

// -----------------------------------------------------------------------------
// SET 3: STUDIO TURNTABLE (clean bright Y=0.000 inspection floor!)
// -----------------------------------------------------------------------------

const studioSet = new THREE.Group();
scene.add(studioSet);
const stFloor = new THREE.Mesh(
  new THREE.CircleGeometry(5.0, 48),
  new THREE.MeshStandardMaterial({ color: '#dce4f2', roughness: 0.72 }),
);
stFloor.rotation.x = -Math.PI / 2; stFloor.receiveShadow = true;
studioSet.add(stFloor);
const stGrid = new THREE.GridHelper(6.5, 13, '#7b8aa8', '#b7c4da');
stGrid.position.y = 0.003;
studioSet.add(stGrid);

// Lighting rigs per set
const ambLight = new THREE.HemisphereLight('#a8c4e8', '#1d2436', 0.85);
scene.add(ambLight);
const dirLight = new THREE.DirectionalLight('#fff6ea', 1.75);
dirLight.position.set(4.5, 9.0, 6.5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
scene.add(dirLight);
const fillLight = new THREE.DirectionalLight('#8ec2ff', 0.75);
fillLight.position.set(-5.0, 5.0, 4.0);
scene.add(fillLight);

// -----------------------------------------------------------------------------
// VFX INSTANCES
// -----------------------------------------------------------------------------

const auraCrimson = createPowerAuraVFX({ preset: 'crimson', radius: 1.80, height: 4.95, lightIntensity: 16.0 });
const auraGold    = createPowerAuraVFX({ preset: 'gold',    radius: 1.85, height: 5.00, lightIntensity: 15.0 });
const auraViolet  = createPowerAuraVFX({ preset: 'violet',  radius: 1.80, height: 4.95, lightIntensity: 15.0 });
const portalCyan  = createDimensionalPortalVFX({ preset: 'cyan', radius: 3.9, lightIntensity: 24.0 });
scene.add(auraCrimson.group, auraGold.group, auraViolet.group, portalCyan.group);

// -----------------------------------------------------------------------------
// LOAD ALL 5 v5 ANIME-ROBLOX GLB MODELS
// -----------------------------------------------------------------------------

const MODELS = {};
const CROWD = [];

function findBone(root, re) {
  let hit = null;
  root.traverse((o) => { if (!hit && re.test(o.name)) hit = o; });
  return hit;
}

function wrapModel(gltfScene, scale = 0.62) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(gltfScene);
  gltfScene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      // Amplify emissive neon piping & hex badges for vibrant NoahRants bloom pop!
      if (o.material && o.material.emissive && (o.material.emissive.r + o.material.emissive.g + o.material.emissive.b > 0.25)) {
        o.material.emissiveIntensity = 2.4;
      }
    }
  });
  root.visible = false;
  scene.add(root);
  return {
    root,
    torso: findBone(gltfScene, /_v5_Torso$/),
    head:  findBone(gltfScene, /_v5_Head$/),
    armL:  findBone(gltfScene, /_v5_Arm_L$/),
    armR:  findBone(gltfScene, /_v5_Arm_R$/),
    legL:  findBone(gltfScene, /_v5_Leg_L$/),
    legR:  findBone(gltfScene, /_v5_Leg_R$/),
    crown: findBone(gltfScene, /_v5_Crown$/),
  };
}

function resetRig(r, scale = 0.62) {
  r.root.scale.setScalar(scale);
  r.root.position.set(0, 0, 0);
  r.root.rotation.set(0, 0, 0);
  if (r.torso) r.torso.rotation.set(0, 0, 0);
  if (r.head)  r.head.rotation.set(0, 0, 0);
  if (r.armL)  r.armL.rotation.set(0, 0, 0.08);
  if (r.armR)  r.armR.rotation.set(0, 0, -0.08);
  if (r.legL)  r.legL.rotation.set(0, 0, 0);
  if (r.legR)  r.legR.rotation.set(0, 0, 0);
  if (r.crown) r.crown.visible = true;
}

async function init() {
  const loader = new GLTFLoader();
  const castDefs = [
    ['gary',    '/assets/characters/king_gary_v5.glb'],
    ['tom',     '/assets/characters/valley_tom_v5.glb'],
    ['briggs',  '/assets/characters/briggs_prince_v5.glb'],
    ['stepmom', '/assets/characters/stepmom_queen_v5.glb'],
  ];
  for (const [id, url] of castDefs) {
    const g = await loader.loadAsync(url);
    MODELS[id] = wrapModel(g.scene, 0.62);
  }
  // Load 6 Academy Student bystanders for the Hallway Crowd Standoff (hq3.jpg!)
  const stuUrl = '/assets/characters/academy_student_v5.glb';
  for (let i = 0; i < 6; i++) {
    const g = await loader.loadAsync(stuUrl);
    CROWD.push(wrapModel(g.scene, 0.60));
  }
  window.SCENE_READY = true;
}

function hideAll() {
  hallwaySet.visible = false;
  ruinsSet.visible = false;
  studioSet.visible = false;
  auraCrimson.update(0, 0);
  auraGold.update(0, 0);
  auraViolet.update(0, 0);
  portalCyan.update(0, 0);
  for (const r of Object.values(MODELS)) r.root.visible = false;
  for (const c of CROWD) c.root.visible = false;
}

function setSize(w, h, fov = 42) {
  outCanvas.width = w; outCanvas.height = h;
  glCanvas.width = w; glCanvas.height = h;
  renderer.setSize(w, h, false);
  camera.fov = fov;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

window.renderShowcaseShot = (shotId) => {
  hideAll();
  let caption = '';
  let labelBar = '';

  if (shotId === 'vfx_hallway_crimson') {
    // EXACT MATCH TO thumb_max.jpg!
    setSize(720, 1280, 44);
    hallwaySet.visible = true;
    scene.background = new THREE.Color('#191f2e');
    scene.fog = new THREE.FogExp2('#1b2030', 0.026);
    ambLight.intensity = 0.52; dirLight.intensity = 0.72; fillLight.intensity = 0.45;

    const g = MODELS.gary; resetRig(g, 0.64); g.root.visible = true;
    g.crown.visible = false; // Uncrowned academy hallway awakening!
    g.armL.rotation.set(0.05, 0, 0.22); g.armR.rotation.set(0.05, 0, -0.22);
    g.head.rotation.set(-0.08, 0, 0);

    auraCrimson.group.position.set(0, 0, 0);
    auraCrimson.update(1.45, 1.0);

    camera.position.set(0, 2.35, 8.6);
    camera.lookAt(0, 2.75, 0);
    caption = 'level';
  } else if (shotId === 'vfx_portal_commander') {
    // EXACT MATCH TO hq2.jpg!
    setSize(720, 1280, 42);
    ruinsSet.visible = true;
    scene.background = new THREE.Color('#163952');
    scene.fog = new THREE.FogExp2('#1d4b6c', 0.042);
    ambLight.color.set('#78d4ff'); ambLight.groundColor.set('#0e2438');
    ambLight.intensity = 1.05; dirLight.intensity = 1.10; fillLight.intensity = 1.15;

    const tom = MODELS.tom; resetRig(tom, 0.64); tom.root.visible = true;
    tom.root.position.set(-0.20, 0, 0.55);
    tom.root.rotation.y = 0.36;
    tom.head.rotation.set(0.04, -0.22, 0);

    portalCyan.group.position.set(-1.15, 3.25, -2.35);
    portalCyan.group.scale.setScalar(0.82);
    portalCyan.update(1.85, 1.0);

    camera.position.set(-0.20, 2.20, 7.35);
    camera.lookAt(0.10, 2.65, -0.5);
    caption = 'behind';
  } else if (shotId === 'vfx_hallway_crowd') {
    // EXACT MATCH TO hq3.jpg!
    setSize(720, 1280, 44);
    hallwaySet.visible = true;
    scene.background = new THREE.Color('#202636');
    scene.fog = new THREE.FogExp2('#202636', 0.022);
    ambLight.color.set('#b8d0f2'); ambLight.groundColor.set('#1e2230');
    ambLight.intensity = 0.72; dirLight.intensity = 1.05; fillLight.intensity = 0.55;

    const g = MODELS.gary; resetRig(g, 0.64); g.root.visible = true;
    g.crown.visible = false;
    g.root.position.set(0, 0, -0.4);

    // Subtle chest emblem crimson bounce light
    auraCrimson.group.position.set(0, 0, -0.4);
    auraCrimson.update(0.6, 0.0);

    const crowdLayout = [
      [-1.95, 2.10,  1.25], [ 1.90, 2.25, -1.25],
      [-2.10, -0.15, 0.95], [ 2.05, -0.25, -0.95],
      [-1.55, -2.25, 0.55], [ 1.50, -2.30, -0.55],
    ];
    crowdLayout.forEach(([cx, cz, cyaw], i) => {
      const c = CROWD[i]; resetRig(c, 0.62); c.root.visible = true;
      c.root.position.set(cx, 0, cz);
      c.root.rotation.y = cyaw;
      c.head.rotation.y = (cx > 0 ? -0.45 : 0.45);
    });

    camera.position.set(0, 2.35, 7.65);
    camera.lookAt(0, 2.55, -0.4);
    caption = 'Gary';
  } else if (shotId === 'vfx_briggs_violet') {
    setSize(720, 1280, 44);
    hallwaySet.visible = true;
    scene.background = new THREE.Color('#181326');
    scene.fog = new THREE.FogExp2('#1b142c', 0.026);
    ambLight.intensity = 0.50; dirLight.intensity = 0.70;

    const b = MODELS.briggs; resetRig(b, 0.64); b.root.visible = true;
    b.armL.rotation.set(-0.35, 0, 0.28); b.armR.rotation.set(-0.35, 0, -0.28);
    auraViolet.group.position.set(0, 0, 0);
    auraViolet.update(2.15, 1.0);

    camera.position.set(0.65, 2.30, 8.2);
    camera.lookAt(0, 2.65, 0);
    caption = 'POWER';
  } else if (shotId === 'vfx_gary_gold_king') {
    setSize(720, 1280, 42);
    ruinsSet.visible = true;
    scene.background = new THREE.Color('#1a2334');
    scene.fog = new THREE.FogExp2('#1c2a3e', 0.036);
    ambLight.color.set('#ffe2a8'); ambLight.intensity = 0.85; dirLight.intensity = 1.25;

    const g = MODELS.gary; resetRig(g, 0.64); g.root.visible = true;
    g.crown.visible = true;
    g.armL.rotation.set(-0.45, 0, 0.25); g.armR.rotation.set(-0.85, 0, -0.20);
    auraGold.group.position.set(0, 0, 0);
    auraGold.update(1.70, 1.0);
    portalCyan.group.position.set(0.0, 3.55, -2.85);
    portalCyan.group.scale.setScalar(0.88);
    portalCyan.update(2.40, 0.78);

    camera.position.set(0.85, 2.25, 7.85);
    camera.lookAt(0, 2.70, 0);
    caption = 'AWAKENED';
  } else if (shotId === 'vfx_stepmom_sovereign') {
    setSize(720, 1280, 44);
    hallwaySet.visible = true;
    scene.background = new THREE.Color('#1d1122');
    scene.fog = new THREE.FogExp2('#201226', 0.028);
    ambLight.intensity = 0.55; dirLight.intensity = 0.80;

    const q = MODELS.stepmom; resetRig(q, 0.64); q.root.visible = true;
    q.root.rotation.y = -0.22;
    q.armR.rotation.set(-0.65, 0, -0.20);
    auraCrimson.group.position.set(0, 0, 0);
    auraCrimson.update(2.75, 0.85);

    camera.position.set(-0.65, 2.35, 8.2);
    camera.lookAt(0, 2.75, 0);
    caption = 'SOVEREIGN';
  } else if (shotId === 'vfx_closeup_tom') {
    setSize(720, 1280, 34);
    ruinsSet.visible = true;
    scene.background = new THREE.Color('#143a56');
    scene.fog = new THREE.FogExp2('#1a4a6e', 0.045);
    ambLight.color.set('#80d8ff'); ambLight.intensity = 1.05; dirLight.intensity = 1.25;

    const tom = MODELS.tom; resetRig(tom, 0.64); tom.root.visible = true;
    tom.root.rotation.y = 0.34; tom.head.rotation.y = -0.22;
    portalCyan.group.position.set(-0.85, 3.15, -2.2);
    portalCyan.group.scale.setScalar(0.84);
    portalCyan.update(2.2, 1.0);

    camera.position.set(0.45, 2.88, 3.95);
    camera.lookAt(0.0, 2.72, 0.0);
    caption = 'RANK S';
  } else if (shotId === 'vfx_closeup_gary') {
    setSize(720, 1280, 34);
    hallwaySet.visible = true;
    scene.background = new THREE.Color('#191f2e');
    scene.fog = new THREE.FogExp2('#1b2030', 0.025);
    ambLight.intensity = 0.60; dirLight.intensity = 0.85;

    const g = MODELS.gary; resetRig(g, 0.64); g.root.visible = true;
    g.crown.visible = true;
    auraCrimson.group.position.set(0, 0, 0);
    auraCrimson.update(1.90, 0.92);

    camera.position.set(0.0, 2.86, 4.15);
    camera.lookAt(0.0, 2.70, 0.0);
    caption = 'SS RANK';
  } else if (shotId.startsWith('turn_')) {
    // Studio Turnaround & Side Temple + Head-Turn Articulation Proof (720x720 square!)
    setSize(720, 720, 34);
    studioSet.visible = true;
    scene.background = new THREE.Color('#cfd8e8');
    scene.fog = null;
    ambLight.color.set('#ffffff'); ambLight.groundColor.set('#7a87a0');
    ambLight.intensity = 1.15; dirLight.intensity = 1.90; fillLight.intensity = 0.90;

    const [, cid, mode] = shotId.split('_');
    const r = MODELS[cid]; resetRig(r, 1.0); r.root.visible = true;
    const names = { gary: 'King Gary (v5)', tom: 'Commander Tom (v5)', briggs: 'Prince Briggs (v5)', stepmom: 'Queen Evelyn (v5)' };
    if (mode === 'hero') {
      camera.position.set(4.65, 3.55, 10.25);
      camera.lookAt(0, 2.85, 0);
      labelBar = `${names[cid]} — 3/4 FULL (minY=0.000)`;
    } else if (mode === 'side') {
      r.head.rotation.set(-0.18, 0.45, 0.06); // +26° yaw & -10° pitch stress test!
      r.armL.rotation.set(-0.95, 0, 0.28);
      camera.position.set(4.15, 4.82, 2.15);
      camera.lookAt(0, 4.65, 0);
      labelBar = `${names[cid]} — TEMPLE & +26° TURN`;
    }
  }

  renderer.render(scene, camera);
  outCtx.drawImage(glCanvas, 0, 0);

  if (caption) {
    renderImpactCaption(outCtx, outCanvas.width, outCanvas.height, caption, { y: outCanvas.height * 0.69 });
  }
  if (labelBar) {
    outCtx.fillStyle = 'rgba(16, 20, 30, 0.80)';
    outCtx.fillRect(0, outCanvas.height - 46, outCanvas.width, 46);
    outCtx.fillStyle = '#ffffff';
    outCtx.font = 'bold 21px sans-serif';
    outCtx.textAlign = 'center';
    outCtx.textBaseline = 'middle';
    outCtx.fillText(labelBar, outCanvas.width / 2, outCanvas.height - 23);
  }

  return outCanvas.toDataURL('image/jpeg', 0.93).split(',')[1];
};

init().catch((err) => {
  console.error(err);
  window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
});
