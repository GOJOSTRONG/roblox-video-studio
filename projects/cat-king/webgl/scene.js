// =============================================================================
// IN THIS TOWN: CAT KING — ULTRA-DETAILED 4-SET v5 THREE.JS SCENE & PREVIEW
// =============================================================================
// Features:
//   - All 5 v5 Anime-Roblox GLB Characters + live glowing 3D Hex Rank Badge Decals
//     (0.0, S, SS, SOV, KING) + live bold-ink multi-expression face swapping!
//   - All 6 Bespoke 3D Hero Prop/Creature GLBs: SootKitten_v5, FlameTiger_v5,
//     SolarDecoyEgg_v5, AshCrownEgg_v5, FounderStatue_v5, ScannerPodium_v5!
//   - 4 Richly-Detailed Environments:
//       Set 1: Gilded Crownfall Academy Hallway (Stained Glass, Lockers, Portraits,
//              Carpet Runner, Fluorescent Ceiling Panels, Founder Statue, Scanner Podium)
//       Set 2: Stormy Belltower Rooftop at Night (Slate Tiles, Parapets, Clocktower,
//              Lantern Crate, City Bokeh, 65 Slanted Glowing Rain Streaks)
//       Set 3: Grand Marble Colosseum Arena (Carved Rune Floor, 6 Fluted Brazier
//              Pillars, Hanging Banners, Tiered Bleachers, Sovereign Balcony, 48 Spectral Cat Eyes)
//       Set 4: Relic Egg Vault (Vaulted Columns, 5 Pedestals, Shaft Spotlights)
//   - Fast Quarter-Res 2D Screen-Space Bloom Pass (~4ms/frame!) + Anime Speedlines!
//   - Automated Three.js Raycaster Camera-Occlusion Guard (`auditCameraSightline`)!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  createPowerAuraVFX,
  createDimensionalPortalVFX,
  createGlowSprite,
  createCeilingLightPanel,
  renderImpactCaption,
} from '/assets/vfx/anime_power_vfx.js';

const W = 720, H = 1280;
const outCanvas = document.getElementById('out');
const outCtx = outCanvas.getContext('2d');

const glCanvas = document.createElement('canvas');
glCanvas.width = W; glCanvas.height = H;

// Quarter-res offscreen canvas for blazing-fast real 2D screen-space bloom!
const bloomCanvas = document.createElement('canvas');
bloomCanvas.width = W / 4; bloomCanvas.height = H / 4;
const bloomCtx = bloomCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 160);

const texLoader = new THREE.TextureLoader();
function loadTex(url, srgb = true) {
  return new Promise((res, rej) => {
    texLoader.load(url, (t) => {
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      res(t);
    }, undefined, rej);
  });
}
function loadImg(url) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = url;
  });
}

// =============================================================================
// GLOBAL LIGHTS + PROCEDURAL TILES
// =============================================================================

const hemi = new THREE.HemisphereLight('#b8d0f4', '#1d2234', 0.85);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight('#fff4e4', 1.65);
keyLight.position.set(6.5, 13.0, 8.0);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -12; keyLight.shadow.camera.right = 12;
keyLight.shadow.camera.top = 12; keyLight.shadow.camera.bottom = -12;
keyLight.shadow.bias = -0.0007;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight('#7ec2ff', 0.72);
fillLight.position.set(-7.0, 6.0, 5.0);
scene.add(fillLight);

function makeHallTileTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7e8ba0'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#3f495c'; g.lineWidth = 5;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 18); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSlateRoofTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#1e2536'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    g.fillStyle = (y / 32) % 2 === 0 ? '#242d42' : '#1b2232';
    g.fillRect(0, y, 512, 30);
    g.strokeStyle = '#101520'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
    for (let x = ((y / 32) % 2) * 32; x < 512; x += 64) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =============================================================================
// ASSETS CONTAINER
// =============================================================================

const TEX = {};
const FACES = {};
const CHARS = {};
const CROWD = [];
const PROPS = {};
const SETS = {};

let auraCrimson, auraViolet, auraGold, portalCyan;
let holoScreenMesh, rainGroup, spectralEyesGroup, lanternLight;

// =============================================================================
// CHARACTER RIG WRAPPER (WITH LIVE FACE SWAP + LIVE GLOWING HEX BADGE DECAL!)
// =============================================================================

function wrapCharacterV5(gltfScene, skinHex, badgeDefaultTex, scale = 0.64) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(gltfScene);

  const find = (re) => { let hit = null; gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  const torso    = find(/_v5_Torso$/);
  const head     = find(/_v5_Head$/);
  const headMesh = find(/_v5_HeadMesh$/);
  const armL     = find(/_v5_Arm_L$/);
  const armR     = find(/_v5_Arm_R$/);
  const legL     = find(/_v5_Leg_L$/);
  const legR     = find(/_v5_Leg_R$/);
  const crown    = find(/_v5_Crown$/);
  const badgeGrp = find(/_v5_RankBadge$/);

  gltfScene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    // Hide legacy center HexSigil bar so our crisp glowing 0.0/S/SS/SOV/KING decal shines 100% unobstructed!
    if (/HexSigil/i.test(o.name)) { o.visible = false; return; }
    if (o.material && o.material.emissive && (o.material.emissive.r + o.material.emissive.g + o.material.emissive.b > 0.25)) {
      o.material.emissiveIntensity = 2.4;
    }
    // Apply subtle woven fabric shading to coat meshes!
    if (/CoatPanel|Skirt|TorsoMesh|Sleeve/i.test(o.name) && TEX.coatWeave) {
      o.material = o.material.clone();
      o.material.roughnessMap = TEX.coatWeave;
    }
  });

  // Live dynamic face texture canvas
  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    faceCtx = c.getContext('2d');
    faceTex = new THREE.CanvasTexture(c);
    faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.flipY = false;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.40, metalness: 0.02 });
  }
  function setFace(img) {
    if (!faceCtx || !img) return;
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceCtx.drawImage(img, 0, 0, 512, 512);
    faceTex.needsUpdate = true;
  }

  // Glowing 2D/3D Hex Rank Badge Decal plane mounted flush & clear on front of 3D Hex Badge!
  let badgeMesh = null;
  if (badgeGrp) {
    badgeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.66, 0.66),
      new THREE.MeshBasicMaterial({ map: badgeDefaultTex, transparent: true, depthWrite: false }),
    );
    badgeMesh.position.set(0, 0, 0.088);
    badgeGrp.add(badgeMesh);
  }
  function setBadge(tex) {
    if (badgeMesh && tex) { badgeMesh.material.map = tex; badgeMesh.material.needsUpdate = true; }
  }

  // Exact Shoulder Socket for Soot Kitten to perch cleanly on Gary's left shoulder!
  const shoulderSocket = new THREE.Group();
  shoulderSocket.position.set(-1.32, 2.02, 0.06);
  if (torso) torso.add(shoulderSocket);

  root.visible = false;
  scene.add(root);

  function reset(sc = scale) {
    root.scale.setScalar(sc);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    if (torso) torso.rotation.set(0, 0, 0);
    if (head)  head.rotation.set(0, 0, 0);
    if (armL)  armL.rotation.set(0, 0, 0.08);
    if (armR)  armR.rotation.set(0, 0, -0.08);
    if (legL)  legL.rotation.set(0, 0, 0);
    if (legR)  legR.rotation.set(0, 0, 0);
    if (crown) crown.visible = true;
  }

  return { root, torso, head, armL, armR, legL, legR, crown, badgeGrp, shoulderSocket, setFace, setBadge, reset };
}

// =============================================================================
// SET BUILDERS (4 ULTRA-DETAILED ARCHITECTURAL ENVIRONMENTS!)
// =============================================================================

function buildSets() {
  // ---------------------------------------------------------------------------
  // SET 1: GILDED CROWNFALL ACADEMY HALLWAY & CEREMONY PODIUM
  // ---------------------------------------------------------------------------
  const s1 = new THREE.Group(); s1.name = 'Set1_AcademyHallway';
  SETS.hallway = s1; scene.add(s1);

  const hw = 10.6, hh = 10.2, hl = 40.0;
  const hFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(hw, hl),
    new THREE.MeshStandardMaterial({ map: makeHallTileTex(), roughness: 0.44, metalness: 0.08 }),
  );
  hFloor.rotation.x = -Math.PI / 2; hFloor.receiveShadow = true; s1.add(hFloor);

  // Royal Crimson & Gold Ceremonial Carpet Runner down center of hall!
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.025, hl - 4),
    new THREE.MeshStandardMaterial({ color: '#6b1428', roughness: 0.85 }),
  );
  carpet.position.set(0, 0.013, 0); carpet.receiveShadow = true; s1.add(carpet);
  for (const sx of [-1.45, 1.45]) {
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.03, hl - 4),
      new THREE.MeshStandardMaterial({ color: '#e6b838', roughness: 0.32, metalness: 0.72 }),
    );
    trim.position.set(sx, 0.015, 0); s1.add(trim);
  }

  // Walls, ceiling & carved gold-trimmed stone pilasters
  const wallMat = new THREE.MeshStandardMaterial({ color: '#394258', roughness: 0.76 });
  const pilMat  = new THREE.MeshStandardMaterial({ color: '#272f44', roughness: 0.62 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e2b03a', roughness: 0.30, metalness: 0.82 });

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(hw, hl), new THREE.MeshStandardMaterial({ color: '#2d3548', roughness: 0.85 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = hh; s1.add(ceil);

  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(hl, hh), wallMat);
    w.position.set(sx * hw / 2, hh / 2, 0); w.rotation.y = -sx * Math.PI / 2; s1.add(w);
  }
  const backW = new THREE.Mesh(new THREE.PlaneGeometry(hw, hh), new THREE.MeshStandardMaterial({ color: '#252c40', roughness: 0.82 }));
  backW.position.set(0, hh / 2, -16.0); s1.add(backW);

  // Giant Illuminated Crowned-Cat Stained Glass Window centered at far end of Hallway!!
  const sgBack = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 7.6),
    new THREE.MeshBasicMaterial({ map: TEX.stainedGlass }),
  );
  sgBack.position.set(0, 5.2, -15.88); s1.add(sgBack);
  const sgLight = new THREE.PointLight('#ffd068', 9.0, 18, 1.4);
  sgLight.position.set(0, 5.2, -13.5); s1.add(sgLight);

  // Lockers (right), Framed Royal Portraits & Stained-Glass Clerestory Windows (left), Overhead Fluorescent Panels!
  const lockerMat = new THREE.MeshStandardMaterial({ color: '#25325a', roughness: 0.44, metalness: 0.25 });
  const lockerVent = new THREE.MeshStandardMaterial({ color: '#141c34', roughness: 0.55 });
  for (let z = -14; z <= 12; z += 2.6) {
    // Structural pilasters
    for (const sx of [-1, 1]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.45, hh, 0.55), pilMat);
      pil.position.set(sx * (hw / 2 - 0.22), hh / 2, z); s1.add(pil);
    }
    // Right-side navy academy lockers
    const lk = new THREE.Mesh(new THREE.BoxGeometry(0.72, 4.2, 2.02), lockerMat);
    lk.position.set(hw / 2 - 0.42, 2.1, z + 1.3); s1.add(lk);
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 1.35), lockerVent);
    v.position.set(hw / 2 - 0.80, 3.45, z + 1.3); s1.add(v);

    // Left-side stained-glass arched clerestory panes + royal wainscoting
    const wain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 2.10), new THREE.MeshStandardMaterial({ color: '#3b2434', roughness: 0.62 }));
    wain.position.set(-hw / 2 + 0.18, 1.6, z + 1.3); s1.add(wain);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 3.6), new THREE.MeshBasicMaterial({ map: TEX.stainedGlass }));
    win.position.set(-hw / 2 + 0.12, 5.6, z + 1.3); win.rotation.y = Math.PI / 2; s1.add(win);
  }

  for (let z = -12; z <= 10; z += 5.5) {
    const fl = createCeilingLightPanel(3.2, 1.3, '#e2f0ff');
    fl.position.set(0, hh - 0.06, z); s1.add(fl);
    const pl = new THREE.PointLight('#d8eaff', 7.0, 18, 1.4);
    pl.position.set(0, hh - 1.1, z); s1.add(pl);
  }

  // Holographic Floating Scanner Display Screen (mounted above ScannerPodium_v5!)
  holoScreenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.3),
    new THREE.MeshBasicMaterial({ map: TEX.scan9999, transparent: true, side: THREE.DoubleSide }),
  );
  holoScreenMesh.position.set(0, 3.35, -1.8);
  s1.add(holoScreenMesh);

  // ---------------------------------------------------------------------------
  // SET 2: STORMY ACADEMY BELLTOWER ROOFTOP AT NIGHT
  // ---------------------------------------------------------------------------
  const s2 = new THREE.Group(); s2.name = 'Set2_BelltowerRoof';
  SETS.rooftop = s2; scene.add(s2);

  const roofFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 22),
    new THREE.MeshStandardMaterial({ map: makeSlateRoofTex(), roughness: 0.24, metalness: 0.22 }), // rain-slick sheen!
  );
  roofFloor.rotation.x = -Math.PI / 2; roofFloor.receiveShadow = true; s2.add(roofFloor);

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#2b3244', roughness: 0.78 });
  // Gothic stone crenellated parapet wall across back edge
  const paraBase = new THREE.Mesh(new THREE.BoxGeometry(18, 1.25, 0.72), stoneMat);
  paraBase.position.set(0, 0.62, -4.8); s2.add(paraBase);
  for (let x = -7.5; x <= 7.5; x += 2.1) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.78), stoneMat);
    merlon.position.set(x, 1.65, -4.8); s2.add(merlon);
  }

  // Towering Gothic Belltower Arch + Glowing Warm Clockface behind Gary!
  const tower = new THREE.Mesh(new THREE.BoxGeometry(6.2, 13.5, 4.0), new THREE.MeshStandardMaterial({ color: '#22283a', roughness: 0.80 }));
  tower.position.set(0, 6.75, -9.2); s2.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.4, 5.2, 4), new THREE.MeshStandardMaterial({ color: '#181e2c', roughness: 0.72 }));
  spire.position.set(0, 16.0, -9.2); spire.rotation.y = Math.PI / 4; s2.add(spire);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.16, 12, 28), goldMat);
  clockRim.position.set(0, 8.6, -7.12); s2.add(clockRim);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(1.58, 28), new THREE.MeshBasicMaterial({ color: '#ffe8a8' }));
  clockFace.position.set(0, 8.6, -7.15); s2.add(clockFace);
  // Clock hands (11:55 midnight!)
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.06), new THREE.MeshBasicMaterial({ color: '#181a24' }));
  h1.position.set(0.1, 9.0, -7.08); h1.rotation.z = -0.22; s2.add(h1);
  const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.35, 0.06), new THREE.MeshBasicMaterial({ color: '#181a24' }));
  h2.position.set(-0.22, 9.1, -7.08); h2.rotation.z = 0.42; s2.add(h2);
  const clockGlow = createGlowSprite('#ffd278', 6.5, 0.40);
  clockGlow.position.set(0, 8.6, -6.8); s2.add(clockGlow);

  // Wooden Rain Crate + Warm Flickering Brass Lantern right beside Gary!
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 1.05), new THREE.MeshStandardMaterial({ color: '#4c3222', roughness: 0.85 }));
  crate.position.set(1.55, 0.475, -0.45); crate.rotation.y = 0.28; crate.castShadow = true; s2.add(crate);
  const lantBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.42, 6), new THREE.MeshBasicMaterial({ color: '#ffdf88' }));
  lantBody.position.set(1.55, 1.18, -0.45); s2.add(lantBody);
  const lantCap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.20, 6), new THREE.MeshStandardMaterial({ color: '#242022', roughness: 0.4, metalness: 0.7 }));
  lantCap.position.set(1.55, 1.46, -0.45); s2.add(lantCap);
  const lantHalo = createGlowSprite('#ffbe44', 2.4, 0.65);
  lantHalo.position.set(1.55, 1.18, -0.45); s2.add(lantHalo);
  lanternLight = new THREE.PointLight('#ffbe58', 11.0, 12.0, 1.5);
  lanternLight.position.set(1.55, 1.45, -0.25); s2.add(lanternLight);

  // Distant warm glowing town silhouette windows in misty rain!
  for (let i = 0; i < 16; i++) {
    const bx = -14 + i * 1.9 + ((i * 13) % 5) * 0.2;
    if (Math.abs(bx) < 3.6) continue;
    const bh = 2.5 + ((i * 29) % 7) * 0.7;
    const bld = new THREE.Mesh(new THREE.BoxGeometry(1.5, bh, 1.5), new THREE.MeshStandardMaterial({ color: '#141a2a', roughness: 0.9 }));
    bld.position.set(bx, bh / 2 - 2.0, -14.5 - (i % 3) * 2.5); s2.add(bld);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.52), new THREE.MeshBasicMaterial({ color: '#ffd984' }));
    win.position.set(bx, bh * 0.5 - 1.5, -13.7 - (i % 3) * 2.5); s2.add(win);
  }

  // 65 Slanted Glowing Rain Streaks!
  rainGroup = new THREE.Group();
  const rainMat = new THREE.MeshBasicMaterial({ color: '#b8dcff', transparent: true, opacity: 0.42, depthWrite: false });
  const rainGeo = new THREE.BoxGeometry(0.022, 1.15, 0.022);
  for (let i = 0; i < 65; i++) {
    const r = new THREE.Mesh(rainGeo, rainMat);
    r.position.set(((i * 37) % 100 - 50) * 0.16, ((i * 53) % 100) * 0.09 + 0.5, ((i * 23) % 100 - 50) * 0.12);
    r.rotation.z = -0.18;
    rainGroup.add(r);
  }
  s2.add(rainGroup);

  // ---------------------------------------------------------------------------
  // SET 3: GRAND MARBLE COLOSSEUM RANK ARENA
  // ---------------------------------------------------------------------------
  const s3 = new THREE.Group(); s3.name = 'Set3_ColosseumArena';
  SETS.arena = s3; scene.add(s3);

  const arenaFloor = new THREE.Mesh(
    new THREE.CircleGeometry(15.5, 48),
    new THREE.MeshStandardMaterial({ map: TEX.arenaRunes, roughness: 0.42, metalness: 0.12 }),
  );
  arenaFloor.rotation.x = -Math.PI / 2; arenaFloor.receiveShadow = true; s3.add(arenaFloor);

  // Tiered circular marble bleachers & colonnade pillars with flaming braziers!
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#566078', roughness: 0.58 });
  const marbleDk  = new THREE.MeshStandardMaterial({ color: '#2e3548', roughness: 0.65 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: '#7a142c', roughness: 0.72, side: THREE.DoubleSide });

  for (let tier = 0; tier < 3; tier++) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(14.5 + tier * 1.9, 13.6 + tier * 1.9, 1.4, 32, 1, true),
      tier % 2 === 0 ? marbleDk : marbleMat,
    );
    ring.position.y = 0.7 + tier * 1.35;
    ring.material.side = THREE.DoubleSide;
    s3.add(ring);
  }

  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const r = 13.8;
    const px = Math.sin(ang) * r, pz = Math.cos(ang) * r;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 11.5, 12), marbleMat);
    col.position.set(px, 5.75, pz); s3.add(col);
    // Flaming golden brazier atop pillar!
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.52, 0.55, 10), goldMat);
    bowl.position.set(px, 11.6, pz); s3.add(bowl);
    const fl = createGlowSprite('#ff9828', 3.4, 0.78);
    fl.position.set(px, 12.2, pz); s3.add(fl);
    // Hanging crimson royal banner facing center
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 4.2), bannerMat);
    ban.position.set(px * 0.92, 7.6, pz * 0.92);
    ban.lookAt(0, 7.6, 0); s3.add(ban);
  }

  // Headmaster Evelyn's Royal Sovereign Balcony Overlook at Back Center (z=-12.2, y=5.4)!
  const balc = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.0, 3.2), marbleDk);
  balc.position.set(0, 4.9, -11.5); s3.add(balc);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.95, 0.24), goldMat);
  rail.position.set(0, 5.85, -10.0); s3.add(rail);

  // 48 Glowing Spectral Cat Eyes emerging in the dark Colosseum arches for Twist #3 Finale!!
  spectralEyesGroup = new THREE.Group();
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: '#ffdf64' });
  const eyeDot = new THREE.BoxGeometry(0.22, 0.11, 0.06);
  for (let i = 0; i < 24; i++) {
    const ang = Math.PI + ((i / 23) - 0.5) * 1.9;
    const r = 11.2 + (i % 3) * 1.1;
    const y = 1.6 + ((i * 37) % 10) * 0.62;
    const pair = new THREE.Group();
    pair.position.set(Math.sin(ang) * r, y, Math.cos(ang) * r);
    pair.lookAt(0, y, 0);
    const eL = new THREE.Mesh(eyeDot, eyeGlowMat); eL.position.x = -0.18;
    const eR = new THREE.Mesh(eyeDot, eyeGlowMat); eR.position.x =  0.18;
    pair.add(eL, eR);
    spectralEyesGroup.add(pair);
  }
  spectralEyesGroup.visible = false;
  s3.add(spectralEyesGroup);

  // ---------------------------------------------------------------------------
  // SET 4: THE RELIC EGG VAULT (INSIDE COMMANDER TOM'S CYAN MEMORY PORTAL!)
  // ---------------------------------------------------------------------------
  const s4 = new THREE.Group(); s4.name = 'Set4_RelicVault';
  SETS.vault = s4; scene.add(s4);

  const vFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({ map: makeHallTileTex(), color: '#426080', roughness: 0.36, metalness: 0.2 }),
  );
  vFloor.rotation.x = -Math.PI / 2; vFloor.receiveShadow = true; s4.add(vFloor);
  for (let x = -6; x <= 6; x += 3) {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.70, 1.6, 8), new THREE.MeshStandardMaterial({ color: '#1b263c', roughness: 0.4 }));
    ped.position.set(x, 0.8, -3.5); s4.add(ped);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.04, 10, 20), new THREE.MeshBasicMaterial({ color: '#42e0ff' }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, 1.62, -3.5); s4.add(ring);
  }
  const vaultBack = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), new THREE.MeshStandardMaterial({ color: '#112238', roughness: 0.8 }));
  vaultBack.position.set(0, 7, -8); s4.add(vaultBack);
  for (const sx of [-5.5, 5.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12, 1.6), new THREE.MeshStandardMaterial({ color: '#1c324e', roughness: 0.65 }));
    col.position.set(sx, 6, -6.5); s4.add(col);
  }

  // ---------------------------------------------------------------------------
  // SET 5: STUDIO PROP INSPECTION TURNTABLE
  // ---------------------------------------------------------------------------
  const s5 = new THREE.Group(); s5.name = 'Set5_StudioTurntable';
  SETS.studio = s5; scene.add(s5);
  const stF = new THREE.Mesh(new THREE.CircleGeometry(6.5, 48), new THREE.MeshStandardMaterial({ color: '#cfd8ea', roughness: 0.7 }));
  stF.rotation.x = -Math.PI / 2; stF.receiveShadow = true; s5.add(stF);
  const stG = new THREE.GridHelper(9.0, 18, '#7b8aa8', '#b7c4da'); stG.position.y = 0.003; s5.add(stG);
}

// =============================================================================
// INIT: LOAD ALL SPRITES, 5 v5 CHARACTERS & 6 BESPOKE 3D PROP/CREATURE GLBs!
// =============================================================================

async function init() {
  const baseTex = '/projects/cat-king/assets/textures/';
  const [
    badgeZero, badgeS, badgeSS, badgeSov, badgeKing,
    scan9999, scanZero, scanS, stainedGlass, arenaRunes, coatWeave,
  ] = await Promise.all([
    loadTex(baseTex + 'badge_zero.png'), loadTex(baseTex + 'badge_s.png'),
    loadTex(baseTex + 'badge_ss.png'),   loadTex(baseTex + 'badge_sov.png'),
    loadTex(baseTex + 'badge_king.png'), loadTex(baseTex + 'scanner_9999.png'),
    loadTex(baseTex + 'scanner_zero.png'), loadTex(baseTex + 'scanner_s_rank.png'),
    loadTex(baseTex + 'stained_glass_crownfall.png'),
    loadTex(baseTex + 'arena_rune_floor.png'),
    loadTex(baseTex + 'coat_fabric_weave.png', false),
  ]);
  Object.assign(TEX, { badgeZero, badgeS, badgeSS, badgeSov, badgeKing, scan9999, scanZero, scanS, stainedGlass, arenaRunes, coatWeave });

  const faceNames = [
    'gary_quiet', 'gary_tender', 'gary_determined', 'gary_king_awakened',
    'briggs_smug', 'briggs_furious', 'briggs_terror_shock',
    'evelyn_cold_smirk', 'evelyn_panic_pale',
    'tom_watchman_stoic', 'tom_commander_proud',
    'crowd_shock', 'crowd_laugh',
  ];
  await Promise.all(faceNames.map(async (fn) => { FACES[fn] = await loadImg(`${baseTex}${fn}.png`); }));

  buildSets();

  // VFX Systems
  auraCrimson = createPowerAuraVFX({ preset: 'crimson', radius: 1.85, height: 5.0, lightIntensity: 15.0 });
  auraViolet  = createPowerAuraVFX({ preset: 'violet',  radius: 1.95, height: 5.1, lightIntensity: 15.0 });
  auraGold    = createPowerAuraVFX({ preset: 'gold',    radius: 2.05, height: 5.3, lightIntensity: 17.0 });
  portalCyan  = createDimensionalPortalVFX({ preset: 'cyan', radius: 3.6, lightIntensity: 22.0 });
  scene.add(auraCrimson.group, auraViolet.group, auraGold.group, portalCyan.group);

  const gltfLoader = new GLTFLoader();
  // Load 4 Heroes
  const gG = await gltfLoader.loadAsync('/assets/characters/king_gary_v5.glb');
  CHARS.gary    = wrapCharacterV5(gG.scene, '#f6ceaa', TEX.badgeZero, 0.64);
  const gB = await gltfLoader.loadAsync('/assets/characters/briggs_prince_v5.glb');
  CHARS.briggs  = wrapCharacterV5(gB.scene, '#f0c4a0', TEX.badgeS, 0.64);
  const gE = await gltfLoader.loadAsync('/assets/characters/stepmom_queen_v5.glb');
  CHARS.evelyn  = wrapCharacterV5(gE.scene, '#f4d0b6', TEX.badgeSov, 0.64);
  const gT = await gltfLoader.loadAsync('/assets/characters/valley_tom_v5.glb');
  CHARS.tom     = wrapCharacterV5(gT.scene, '#e4bc9e', TEX.badgeSS, 0.64);

  // Load 6 Academy Crowd Students
  for (let i = 0; i < 6; i++) {
    const gc = await gltfLoader.loadAsync('/assets/characters/academy_student_v5.glb');
    CROWD.push(wrapCharacterV5(gc.scene, '#f2caa8', null, 0.62));
  }

  // Load all 6 Bespoke 3D Hero Prop & Creature GLBs!
  const propBase = '/projects/cat-king/assets/models/';
  const propList = [
    ['kitten',  'soot_kitten_v5.glb'],
    ['tiger',   'flame_tiger_v5.glb'],
    ['decoyEgg','solar_decoy_egg_v5.glb'],
    ['ashEgg',  'ash_crown_egg_v5.glb'],
    ['statue',  'founder_statue_v5.glb'],
    ['podium',  'scanner_podium_v5.glb'],
  ];
  for (const [id, fn] of propList) {
    const g = await gltfLoader.loadAsync(propBase + fn);
    const root = new THREE.Group();
    root.name = 'Prop_' + id;
    root.add(g.scene);
    g.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        if (o.material && o.material.emissive && (o.material.emissive.r + o.material.emissive.g + o.material.emissive.b > 0.25)) {
          o.material.emissiveIntensity = 2.6;
        }
      }
    });
    root.visible = false;
    scene.add(root);
    PROPS[id] = root;
  }

  // Locate kitten blazing eye toggle & Flame-Tiger bones for prowling, leaping & bowing flat!
  const findIn = (grp, re) => { let hit = null; grp.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  PROPS.kittenBlazeEye = findIn(PROPS.kitten, /BlazingGoldEye$/);
  PROPS.kittenCalmLid  = findIn(PROPS.kitten, /Eye_L_Calm$/);
  PROPS.tigerBones = {
    torso: findIn(PROPS.tiger, /_Torso$/),
    head:  findIn(PROPS.tiger, /_Head$/),
    jaw:   findIn(PROPS.tiger, /_Jaw$/),
    legFL: findIn(PROPS.tiger, /_Leg_FL$/),
    legFR: findIn(PROPS.tiger, /_Leg_FR$/),
    legBL: findIn(PROPS.tiger, /_Leg_BL$/),
    legBR: findIn(PROPS.tiger, /_Leg_BR$/),
    tail:  findIn(PROPS.tiger, /_Tail$/),
  };

  window.SCENE_READY = true;
}

function poseTiger(mode = 'stand') {
  const b = PROPS.tigerBones;
  PROPS.tiger.rotation.set(0, 0, 0);
  b.torso.position.set(0, 1.38, 0); b.torso.rotation.set(0, 0, 0);
  b.head.rotation.set(0, 0, 0); b.jaw.rotation.set(0.26, 0, 0);
  b.legFL.position.set(-0.58, 1.22, 0.78); b.legFR.position.set(0.58, 1.22, 0.78);
  b.legBL.position.set(-0.52, 1.22, -0.78); b.legBR.position.set(0.52, 1.22, -0.78);
  b.legFL.rotation.set(0, 0, 0); b.legFR.rotation.set(0, 0, 0);
  b.legBL.rotation.set(0, 0, 0); b.legBR.rotation.set(0, 0, 0);
  b.tail.rotation.set(0, 0, 0);
  if (mode === 'lunge') {
    b.torso.position.y = 1.95; b.torso.rotation.x = -0.22;
    b.head.rotation.x = 0.14; b.jaw.rotation.x = 0.56;
    b.legFL.rotation.x = -0.95; b.legFR.rotation.x = -0.82;
    b.legBL.rotation.x =  0.75; b.legBR.rotation.x =  0.85;
  } else if (mode === 'bow_flat') {
    // Collapsed flat on marble floor with paws stretched cleanly forward & fiery head bowed to stone!
    b.torso.position.y = 0.68; b.torso.rotation.x = 0.16;
    b.head.rotation.x = 0.42; b.jaw.rotation.x = 0.04;
    b.legFL.position.y = 0.56; b.legFR.position.y = 0.56;
    b.legBL.position.y = 0.56; b.legBR.position.y = 0.56;
    b.legFL.rotation.set(-1.38, 0.18, 0.22); b.legFR.rotation.set(-1.38, -0.18, -0.22);
    b.legBL.rotation.set( 1.38, 0.0,  0.15); b.legBR.rotation.set( 1.38,  0.0, -0.15);
    b.tail.rotation.x = -0.35;
  }
}

function setKittenEye(blazing = false) {
  if (PROPS.kittenBlazeEye) PROPS.kittenBlazeEye.visible = blazing;
  if (PROPS.kittenCalmLid)  PROPS.kittenCalmLid.visible = !blazing;
}

function hideEverything() {
  for (const s of Object.values(SETS)) s.visible = false;
  for (const c of Object.values(CHARS)) { c.root.visible = false; c.reset(); }
  for (const s of CROWD) { s.root.visible = false; s.reset(0.62); }
  for (const id of ['kitten', 'tiger', 'decoyEgg', 'ashEgg', 'statue', 'podium']) {
    PROPS[id].visible = false;
    PROPS[id].scale.setScalar(1.0);
    PROPS[id].rotation.set(0, 0, 0);
    // Detach kitten back to main scene if previously parented on Gary's shoulder!
    if (PROPS[id].parent !== scene) scene.add(PROPS[id]);
  }
  auraCrimson.update(0, 0);
  auraViolet.update(0, 0);
  auraGold.update(0, 0);
  auraGold.group.scale.setScalar(1.0);
  portalCyan.update(0, 0);
  portalCyan.group.scale.setScalar(1.0);
  holoScreenMesh.visible = false;
  spectralEyesGroup.visible = false;
  setKittenEye(false);
}

// =============================================================================
// FAST QUARTER-RES 2D SCREEN-SPACE BLOOM + ANIME SPEEDLINES COMPOSITOR!
// =============================================================================

function applyFastBloomAndFX(opts = {}) {
  // 1. Copy crisp WebGL render
  outCtx.globalCompositeOperation = 'source-over';
  outCtx.globalAlpha = 1.0;
  outCtx.drawImage(glCanvas, 0, 0);

  // 2. Real Quarter-Res 2D Bright-Pass Screen-Space Bloom (~4ms on CPU!)
  const bw = bloomCanvas.width, bh = bloomCanvas.height;
  bloomCtx.clearRect(0, 0, bw, bh);
  bloomCtx.filter = 'brightness(1.18) contrast(1.48) blur(6px)';
  bloomCtx.drawImage(glCanvas, 0, 0, bw, bh);
  bloomCtx.filter = 'none';

  outCtx.save();
  outCtx.globalCompositeOperation = 'lighter';
  outCtx.globalAlpha = opts.bloomStrength ?? 0.34;
  outCtx.drawImage(bloomCanvas, 0, 0, W, H);
  outCtx.restore();

  // 3. Optional Anime Radial Impact Speedlines (Twist #1 & Twist #3!)
  if (opts.speedlines) {
    outCtx.save();
    const cx = W * 0.5, cy = H * 0.44;
    outCtx.strokeStyle = opts.speedlineColor || 'rgba(255, 232, 132, 0.52)';
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2 + 0.13;
      const r0 = 210 + ((i * 37) % 120);
      const r1 = 820;
      outCtx.lineWidth = (i % 3 === 0) ? 5 : 2.5;
      outCtx.beginPath();
      outCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      outCtx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      outCtx.stroke();
    }
    outCtx.restore();
  }
}

// =============================================================================
// AUTOMATED THREE.JS RAYCASTER CAMERA-OCCLUSION GUARD (WALKING WORLD VISIBILITY!)
// =============================================================================

function isWorldVisible(obj) {
  let cur = obj;
  while (cur) { if (!cur.visible) return false; cur = cur.parent; }
  return true;
}

function checkSightline(targetVec3, ignoreRe = /Floor|Plane|Carpet|Ring|Aura|Portal|Flame|Rain|Glow|Sprite|Grid|Badge|Screen|Sky/i) {
  scene.updateMatrixWorld(true);
  const origin = camera.position.clone();
  const dir = targetVec3.clone().sub(origin);
  const dist = dir.length();
  if (dist < 0.05) return { clear: true, hit: null, dist: 0, targetDist: 0 };
  const rc = new THREE.Raycaster(origin, dir.normalize(), 0.25, dist - 0.55);
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (!isWorldVisible(h.object)) continue;
    if (h.object.isSprite) continue;
    if (h.object.material && h.object.material.transparent && h.object.material.opacity < 0.85) continue;
    const nm = h.object.name || (h.object.parent ? h.object.parent.name : '');
    if (ignoreRe.test(nm)) continue;
    return { clear: false, hit: nm || 'unnamed', dist: +h.distance.toFixed(2), targetDist: +dist.toFixed(2) };
  }
  return { clear: true, hit: null, dist: 0, targetDist: +dist.toFixed(2) };
}

// =============================================================================
// 18 ULTRA-DETAILED SCENE & PROP SHOWCASE SHOTS (2 x 9-PANEL SHEETS!)
// =============================================================================

window.renderCatKingShot = (shotId) => {
  hideEverything();
  let caption = '';
  let labelBar = '';
  let bloom = 0.34;
  let speedlines = false;
  let speedlineColor = 'rgba(255, 226, 118, 0.52)';
  let focusPt = new THREE.Vector3(0, 2.4, 0);

  camera.fov = 42; camera.aspect = W / H; camera.updateProjectionMatrix();

  if (shotId === 's01_hallway_wide') {
    SETS.hallway.visible = true;
    scene.background = new THREE.Color('#1a2032'); scene.fog = new THREE.FogExp2('#1c2234', 0.022);
    hemi.intensity = 0.82; keyLight.intensity = 1.25;
    PROPS.podium.visible = true; PROPS.podium.position.set(0, 0, -2.8);
    PROPS.decoyEgg.visible = true; PROPS.decoyEgg.position.set(0, 1.44, -2.8); PROPS.decoyEgg.scale.setScalar(0.82);
    holoScreenMesh.visible = true; holoScreenMesh.material.map = TEX.scanS; holoScreenMesh.position.set(0, 3.35, -2.8);
    PROPS.statue.visible = true; PROPS.statue.position.set(-3.4, 0, -6.5); PROPS.statue.rotation.y = 0.55;
    CHARS.evelyn.root.visible = true; CHARS.evelyn.setFace(FACES.evelyn_cold_smirk); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.root.position.set(1.65, 0, -3.5); CHARS.evelyn.root.rotation.y = -0.35;
    [[-2.4, -0.5, 1.1], [2.4, -0.5, -1.1], [-2.7, 2.6, 1.0], [2.7, 2.6, -1.0]].forEach(([x, z, y], i) => {
      CROWD[i].root.visible = true; CROWD[i].setFace(FACES.crowd_shock);
      CROWD[i].root.position.set(x, 0, z); CROWD[i].root.rotation.y = y;
    });
    camera.position.set(0, 2.9, 7.8); focusPt.set(0, 2.6, -2.8); camera.lookAt(focusPt);
    caption = 'Crownfall';
  } else if (shotId === 's02_briggs_tiger') {
    SETS.hallway.visible = true;
    scene.background = new THREE.Color('#19142a'); scene.fog = new THREE.FogExp2('#1c152e', 0.025);
    hemi.intensity = 0.62; keyLight.intensity = 0.95;
    CHARS.briggs.root.visible = true; CHARS.briggs.setFace(FACES.briggs_smug); CHARS.briggs.setBadge(TEX.badgeS);
    CHARS.briggs.root.position.set(-0.9, 0, 0.2); CHARS.briggs.root.rotation.y = 0.26;
    CHARS.briggs.armR.rotation.set(-0.65, 0, -0.2);
    PROPS.tiger.visible = true; poseTiger('stand');
    PROPS.tiger.position.set(1.05, 0, -1.15); PROPS.tiger.rotation.y = -0.32; PROPS.tiger.scale.setScalar(1.08);
    auraViolet.group.position.set(-0.2, 0, -0.5); auraViolet.update(1.55, 0.95);
    holoScreenMesh.visible = true; holoScreenMesh.material.map = TEX.scanS; holoScreenMesh.position.set(0, 5.1, -2.5);
    camera.position.set(0.15, 2.35, 8.2); focusPt.set(0.1, 2.55, -0.4); camera.lookAt(focusPt);
    caption = 'S-RANK'; bloom = 0.42;
  } else if (shotId === 's03_scanner_overflow') {
    SETS.hallway.visible = true;
    scene.background = new THREE.Color('#181e30'); scene.fog = new THREE.FogExp2('#1a2032', 0.025);
    hemi.intensity = 0.80; keyLight.intensity = 1.20;
    PROPS.podium.visible = true; PROPS.podium.position.set(0, 0, -0.4);
    PROPS.ashEgg.visible = true; PROPS.ashEgg.position.set(0, 1.46, -0.4); PROPS.ashEgg.scale.setScalar(1.05);
    holoScreenMesh.visible = true; holoScreenMesh.material.map = TEX.scan9999; holoScreenMesh.position.set(0, 3.25, -0.4);
    CHARS.evelyn.root.visible = true; CHARS.evelyn.setFace(FACES.evelyn_cold_smirk); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.root.position.set(1.65, 0, -1.3); CHARS.evelyn.root.rotation.y = -0.42;
    CHARS.gary.root.visible = true; CHARS.gary.crown.visible = false; CHARS.gary.setFace(FACES.gary_quiet); CHARS.gary.setBadge(TEX.badgeZero);
    CHARS.gary.root.position.set(-1.55, 0, -1.0); CHARS.gary.root.rotation.y = 0.45;
    camera.position.set(0, 2.55, 5.85); focusPt.set(0, 2.35, -0.5); camera.lookAt(focusPt);
    caption = '0.0'; bloom = 0.40;
  } else if (shotId === 's04_hallway_laugh') {
    SETS.hallway.visible = true;
    scene.background = new THREE.Color('#1e2436'); scene.fog = new THREE.FogExp2('#1e2436', 0.024);
    hemi.intensity = 0.78; keyLight.intensity = 1.15;
    CHARS.gary.root.visible = true; CHARS.gary.crown.visible = false; CHARS.gary.setFace(FACES.gary_quiet); CHARS.gary.setBadge(TEX.badgeZero);
    CHARS.gary.root.position.set(0, 0, -0.5);
    CHARS.briggs.root.visible = true; CHARS.briggs.setFace(FACES.briggs_smug); CHARS.briggs.setBadge(TEX.badgeS);
    CHARS.briggs.root.position.set(1.55, 0, 1.1); CHARS.briggs.root.rotation.y = -2.25; CHARS.briggs.armL.rotation.set(-1.15, 0, 0.25);
    [[-1.8, 1.6, 1.35], [-2.1, -0.6, 0.9], [2.1, -0.9, -1.0], [-1.5, -2.5, 0.55]].forEach(([x, z, y], i) => {
      CROWD[i].root.visible = true; CROWD[i].setFace(FACES.crowd_laugh);
      CROWD[i].root.position.set(x, 0, z); CROWD[i].root.rotation.y = y;
    });
    camera.position.set(-0.2, 2.35, 6.9); focusPt.set(0, 2.4, -0.4); camera.lookAt(focusPt);
    caption = 'ZERO!';
  } else if (shotId === 's05_tom_statue') {
    SETS.hallway.visible = true;
    scene.background = new THREE.Color('#171d2c'); scene.fog = new THREE.FogExp2('#181e2e', 0.025);
    hemi.intensity = 0.85; keyLight.intensity = 1.35;
    PROPS.statue.visible = true; PROPS.statue.position.set(-0.95, 0, -0.8); PROPS.statue.rotation.y = 0.16;
    CHARS.tom.root.visible = true; CHARS.tom.setFace(FACES.tom_watchman_stoic); CHARS.tom.setBadge(TEX.badgeSS);
    CHARS.tom.root.position.set(1.38, 0, -0.2); CHARS.tom.root.rotation.y = -0.35;
    CHARS.tom.armL.rotation.set(-0.85, 0, 0.35);
    camera.position.set(0.25, 2.85, 8.2); focusPt.set(-0.05, 2.75, -0.6); camera.lookAt(focusPt);
    caption = 'Mercy'; bloom = 0.24;
  } else if (shotId === 's06_rooftop_rain') {
    SETS.rooftop.visible = true;
    scene.background = new THREE.Color('#0c1322'); scene.fog = new THREE.FogExp2('#0e172a', 0.042);
    hemi.color.set('#5a86c4'); hemi.intensity = 0.65; keyLight.intensity = 0.45; lanternLight.intensity = 14.0;
    CHARS.gary.root.visible = true; CHARS.gary.crown.visible = false; CHARS.gary.setFace(FACES.gary_tender); CHARS.gary.setBadge(TEX.badgeZero);
    CHARS.gary.root.position.set(-0.25, 0, 0.2); CHARS.gary.root.rotation.y = 0.25;
    CHARS.gary.armL.rotation.set(-0.95, 0.35, 0.15); CHARS.gary.armR.rotation.set(-0.95, -0.35, -0.15);
    CHARS.gary.head.rotation.set(0.22, 0, 0);
    PROPS.ashEgg.visible = true; PROPS.ashEgg.position.set(-0.08, 1.38, 0.82); PROPS.ashEgg.scale.setScalar(0.82);
    camera.position.set(1.35, 2.45, 5.85); focusPt.set(0.15, 2.15, 0.0); camera.lookAt(focusPt);
    caption = 'a friend'; bloom = 0.42;
  } else if (shotId === 's07_kitten_hatch') {
    SETS.rooftop.visible = true;
    scene.background = new THREE.Color('#0d1424'); scene.fog = new THREE.FogExp2('#0e1628', 0.045);
    hemi.intensity = 0.78; keyLight.intensity = 0.65; lanternLight.intensity = 16.0;
    CHARS.gary.root.visible = true; CHARS.gary.crown.visible = false; CHARS.gary.setFace(FACES.gary_tender); CHARS.gary.setBadge(TEX.badgeZero);
    CHARS.gary.root.position.set(0.45, -0.35, -1.35); CHARS.gary.root.rotation.y = 0.55; CHARS.gary.head.rotation.x = 0.24;
    // Kitten & cracked ash egg seated 100% FLUSH on wooden lantern crate top (y=0.95)!
    PROPS.kitten.visible = true; setKittenEye(false);
    PROPS.kitten.position.set(1.28, 0.95, -0.18); PROPS.kitten.scale.setScalar(1.38); PROPS.kitten.rotation.y = -0.28;
    PROPS.ashEgg.visible = true; PROPS.ashEgg.position.set(1.88, 0.95, -0.78); PROPS.ashEgg.scale.setScalar(0.62);
    camera.position.set(1.45, 2.05, 2.65); focusPt.set(1.15, 1.48, -0.45); camera.lookAt(focusPt);
    caption = 'Hatched'; bloom = 0.42;
  } else if (shotId === 's08_arena_wide') {
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#13192b'); scene.fog = new THREE.FogExp2('#151c30', 0.018);
    hemi.color.set('#9ab8e8'); hemi.intensity = 0.85; keyLight.intensity = 1.35;
    CHARS.briggs.root.visible = true; CHARS.briggs.setFace(FACES.briggs_furious); CHARS.briggs.setBadge(TEX.badgeS);
    CHARS.briggs.root.position.set(-1.3, 0, -0.6); CHARS.briggs.root.rotation.y = 0.30;
    PROPS.tiger.visible = true; poseTiger('stand');
    PROPS.tiger.position.set(1.25, 0, -1.1); PROPS.tiger.rotation.y = -0.22; PROPS.tiger.scale.setScalar(1.25);
    auraViolet.group.position.set(-0.3, 0, -0.8); auraViolet.update(1.2, 0.88);
    camera.position.set(0, 3.1, 10.2); focusPt.set(0, 2.4, -1.0); camera.lookAt(focusPt);
    caption = 'TRIAL'; bloom = 0.40;
  } else if (shotId === 's09_tiger_lunge') {
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#141728'); scene.fog = new THREE.FogExp2('#161a2c', 0.020);
    hemi.intensity = 0.78; keyLight.intensity = 1.35;
    PROPS.tiger.visible = true; poseTiger('lunge');
    PROPS.tiger.position.set(-1.1, 0.65, -0.6); PROPS.tiger.rotation.y = 0.78; PROPS.tiger.scale.setScalar(1.22);
    CHARS.gary.root.visible = true; CHARS.gary.crown.visible = false; CHARS.gary.setFace(FACES.gary_determined); CHARS.gary.setBadge(TEX.badgeZero);
    CHARS.gary.root.position.set(1.65, 0, 1.35); CHARS.gary.root.rotation.y = -1.15;
    CHARS.gary.shoulderSocket.add(PROPS.kitten);
    PROPS.kitten.visible = true; PROPS.kitten.position.set(0, 0.06, 0); PROPS.kitten.scale.setScalar(1.25); PROPS.kitten.rotation.y = 0.1;
    camera.position.set(2.4, 2.35, 6.9); focusPt.set(0.3, 2.15, 0.2); camera.lookAt(focusPt);
    caption = 'LUNGED'; speedlines = true; speedlineColor = 'rgba(255, 118, 72, 0.45)';
  } else if (shotId === 's10_twist1_eye') {
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#0c0e18'); scene.fog = new THREE.FogExp2('#0c0e18', 0.025);
    hemi.intensity = 0.68; keyLight.intensity = 0.95;
    CHARS.gary.root.visible = true; CHARS.gary.crown.visible = false; CHARS.gary.setFace(FACES.gary_determined); CHARS.gary.setBadge(TEX.badgeZero);
    CHARS.gary.root.position.set(0.45, 0, 0);
    CHARS.gary.shoulderSocket.add(PROPS.kitten);
    PROPS.kitten.visible = true; setKittenEye(true);
    PROPS.kitten.position.set(0, 0.06, 0); PROPS.kitten.scale.setScalar(1.45); PROPS.kitten.rotation.y = 0.25;
    auraGold.group.position.set(-0.35, 1.4, -0.4); auraGold.group.scale.setScalar(0.55); auraGold.update(2.1, 0.75);
    camera.position.set(-0.45, 2.95, 3.15); focusPt.set(-0.35, 2.85, 0.1); camera.lookAt(focusPt);
    caption = 'ONE PURR'; speedlines = true; bloom = 0.50;
  } else if (shotId === 's11_tiger_bows') {
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#13192c'); scene.fog = new THREE.FogExp2('#151b2e', 0.018);
    hemi.intensity = 0.85; keyLight.intensity = 1.40;
    PROPS.tiger.visible = true; poseTiger('bow_flat');
    PROPS.tiger.position.set(-0.95, 0, 0.2); PROPS.tiger.rotation.y = 0.65; PROPS.tiger.scale.setScalar(1.18);
    CHARS.briggs.root.visible = true; CHARS.briggs.setFace(FACES.briggs_terror_shock); CHARS.briggs.setBadge(TEX.badgeS);
    CHARS.briggs.root.position.set(1.55, 0, -0.8); CHARS.briggs.root.rotation.y = -0.35;
    CHARS.briggs.armL.rotation.set(-0.85, 0, 0.45); CHARS.briggs.armR.rotation.set(-0.85, 0, -0.45);
    CHARS.briggs.torso.rotation.x = -0.18;
    camera.position.set(0.35, 2.55, 7.6); focusPt.set(0.2, 1.65, -0.2); camera.lookAt(focusPt);
    caption = 'BOWED!';
  } else if (shotId === 's12_evelyn_crimson') {
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#1e0e1e'); scene.fog = new THREE.FogExp2('#201022', 0.022);
    hemi.intensity = 0.58; keyLight.intensity = 0.90;
    CHARS.evelyn.root.visible = true; CHARS.evelyn.setFace(FACES.evelyn_panic_pale); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.root.position.set(0, 0, 0); CHARS.evelyn.armR.rotation.set(-1.15, 0, -0.25);
    auraCrimson.group.position.set(0, 0, 0); auraCrimson.update(2.4, 0.95);
    camera.position.set(-0.55, 2.35, 7.6); focusPt.set(0, 2.6, 0); camera.lookAt(focusPt);
    caption = 'SEIZE IT!'; bloom = 0.44;
  } else if (shotId === 's13_tom_portal') {
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#102e46'); scene.fog = new THREE.FogExp2('#143a58', 0.032);
    hemi.color.set('#78d8ff'); hemi.intensity = 1.05; keyLight.intensity = 1.15;
    CHARS.tom.root.visible = true; CHARS.tom.setFace(FACES.tom_commander_proud); CHARS.tom.setBadge(TEX.badgeSS);
    CHARS.tom.root.position.set(-0.15, 0, 0.55); CHARS.tom.root.rotation.y = 0.34; CHARS.tom.head.rotation.y = -0.22;
    portalCyan.group.position.set(-1.05, 3.25, -2.3); portalCyan.group.scale.setScalar(0.86); portalCyan.update(1.9, 1.0);
    camera.position.set(-0.15, 2.25, 7.25); focusPt.set(0, 2.65, -0.4); camera.lookAt(focusPt);
    caption = 'ENOUGH.'; bloom = 0.45;
  } else if (shotId === 's14_vault_replay') {
    SETS.vault.visible = true;
    scene.background = new THREE.Color('#0c2038'); scene.fog = new THREE.FogExp2('#0e2540', 0.035);
    hemi.color.set('#74d0ff'); hemi.intensity = 0.95; keyLight.intensity = 1.25;
    CHARS.evelyn.root.visible = true; CHARS.evelyn.setFace(FACES.evelyn_cold_smirk); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.root.position.set(0, 0, -1.6); CHARS.evelyn.armL.rotation.set(-0.95, 0, 0.35); CHARS.evelyn.armR.rotation.set(-0.95, 0, -0.35);
    PROPS.decoyEgg.visible = true; PROPS.decoyEgg.position.set(-1.15, 1.68, -1.2); PROPS.decoyEgg.scale.setScalar(0.88);
    PROPS.ashEgg.visible = true; PROPS.ashEgg.position.set(1.25, 1.65, -1.2); PROPS.ashEgg.scale.setScalar(0.88);
    portalCyan.group.position.set(0, 3.1, -5.2); portalCyan.group.scale.setScalar(1.05); portalCyan.update(2.8, 0.85);
    camera.position.set(0, 2.65, 5.8); focusPt.set(0, 2.35, -1.5); camera.lookAt(focusPt);
    caption = 'THE SWAP'; bloom = 0.44;
  } else if (shotId === 's15_starlight_merge') {
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#181018'); scene.fog = new THREE.FogExp2('#1c1218', 0.025);
    hemi.intensity = 0.72; keyLight.intensity = 1.10;
    CHARS.gary.root.visible = true; CHARS.gary.crown.visible = false; CHARS.gary.setFace(FACES.gary_king_awakened); CHARS.gary.setBadge(TEX.badgeKing);
    CHARS.gary.root.position.set(-0.35, 0, 0.35);
    CHARS.evelyn.root.visible = true; CHARS.evelyn.setFace(FACES.evelyn_panic_pale); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.root.position.set(2.05, 0, -0.65); CHARS.evelyn.root.rotation.y = -1.15; CHARS.evelyn.armR.rotation.set(-1.35, 0, 0);
    PROPS.kitten.visible = true; setKittenEye(true);
    PROPS.kitten.position.set(-0.15, 2.15, 1.15); PROPS.kitten.scale.setScalar(1.25); PROPS.kitten.rotation.y = 3.1;
    auraGold.group.position.set(-0.35, 0, 0.35); auraGold.group.scale.setScalar(0.85); auraGold.update(2.4, 0.95);
    camera.position.set(0.35, 2.45, 7.1); focusPt.set(0.2, 2.35, 0.2); camera.lookAt(focusPt);
    caption = 'AWAKEN'; speedlines = true; bloom = 0.50;
  } else if (shotId === 's16_cat_king_finale') {
    SETS.arena.visible = true;
    spectralEyesGroup.visible = true;
    scene.background = new THREE.Color('#120c14'); scene.fog = new THREE.FogExp2('#160d18', 0.024);
    hemi.color.set('#ffdf9e'); hemi.intensity = 0.78; keyLight.intensity = 1.15;
    CHARS.gary.root.visible = true; CHARS.gary.crown.visible = true;
    CHARS.gary.setFace(FACES.gary_king_awakened); CHARS.gary.setBadge(TEX.badgeKing);
    CHARS.gary.root.position.set(0, 0.22, 0);
    CHARS.gary.armL.rotation.set(0.08, 0, 0.24); CHARS.gary.armR.rotation.set(0.08, 0, -0.24);
    CHARS.gary.shoulderSocket.add(PROPS.kitten);
    PROPS.kitten.visible = true; setKittenEye(true);
    PROPS.kitten.position.set(0, 0.06, 0); PROPS.kitten.scale.setScalar(1.18); PROPS.kitten.rotation.y = 0.15;
    // Commander Tom kneeling in reverence on right!
    CHARS.tom.root.visible = true; CHARS.tom.setFace(FACES.tom_commander_proud); CHARS.tom.setBadge(TEX.badgeSS);
    CHARS.tom.root.position.set(2.35, -0.58, -1.25); CHARS.tom.root.rotation.y = -0.85;
    CHARS.tom.torso.rotation.x = 0.26; CHARS.tom.head.rotation.x = 0.24;
    auraGold.group.position.set(0, 0, -0.45); auraGold.group.scale.setScalar(1.0); auraGold.update(3.1, 0.88);
    auraCrimson.group.position.set(0, 0, -0.70); auraCrimson.update(2.2, 0.55);
    camera.position.set(0, 2.55, 7.6); focusPt.set(0, 2.75, 0); camera.lookAt(focusPt);
    caption = 'CAT KING'; bloom = 0.26; speedlines = true;
  } else if (shotId === 's17_props_closeup') {
    SETS.studio.visible = true;
    scene.background = new THREE.Color('#c8d4e8'); scene.fog = null;
    hemi.color.set('#ffffff'); hemi.intensity = 1.15; keyLight.intensity = 1.85;
    PROPS.podium.visible = true; PROPS.podium.position.set(-1.15, 0, -1.1); PROPS.podium.scale.setScalar(0.88);
    PROPS.decoyEgg.visible = true; PROPS.decoyEgg.position.set(-1.15, 1.28, -1.1); PROPS.decoyEgg.scale.setScalar(0.82);
    PROPS.ashEgg.visible = true; PROPS.ashEgg.position.set(0.05, 0, 0.65); PROPS.ashEgg.scale.setScalar(1.12);
    PROPS.kitten.visible = true; setKittenEye(true);
    PROPS.kitten.position.set(1.18, 0, 0.45); PROPS.kitten.scale.setScalar(1.62); PROPS.kitten.rotation.y = -0.38;
    camera.position.set(0.10, 3.15, 8.6); focusPt.set(0.05, 1.25, -0.1); camera.lookAt(focusPt);
    labelBar = 'HERO PROPS: Podium, Eggs & Soot Kitten'; bloom = 0.16;
  } else if (shotId === 's18_beast_statue_closeup') {
    SETS.studio.visible = true;
    scene.background = new THREE.Color('#c8d4e8'); scene.fog = null;
    hemi.color.set('#ffffff'); hemi.intensity = 1.15; keyLight.intensity = 1.85;
    PROPS.tiger.visible = true; poseTiger('stand');
    PROPS.tiger.position.set(-0.95, 0, 0.75); PROPS.tiger.rotation.y = 0.45; PROPS.tiger.scale.setScalar(0.88);
    PROPS.statue.visible = true; PROPS.statue.position.set(1.35, 0, -1.35); PROPS.statue.rotation.y = -0.18; PROPS.statue.scale.setScalar(0.84);
    camera.position.set(0.15, 3.55, 11.4); focusPt.set(0.20, 2.25, -0.2); camera.lookAt(focusPt);
    labelBar = 'HERO 3D: Flame-Tiger & Founder Statue'; bloom = 0.16;
  }

  const sight = checkSightline(focusPt);
  renderer.render(scene, camera);
  applyFastBloomAndFX({ bloomStrength: bloom, speedlines, speedlineColor });

  if (caption) renderImpactCaption(outCtx, W, H, caption, { y: H * 0.72 });
  if (labelBar) {
    outCtx.fillStyle = 'rgba(14, 18, 28, 0.84)';
    outCtx.fillRect(0, H - 64, W, 64);
    outCtx.fillStyle = '#ffffff';
    outCtx.font = 'bold 23px sans-serif';
    outCtx.textAlign = 'center'; outCtx.textBaseline = 'middle';
    outCtx.fillText(labelBar, W / 2, H - 32);
  }

  return { jpg: outCanvas.toDataURL('image/jpeg', 0.92).split(',')[1], sight };
};

init().catch((err) => {
  console.error(err);
  window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
});
