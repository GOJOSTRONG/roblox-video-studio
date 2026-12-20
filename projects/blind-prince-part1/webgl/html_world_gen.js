// HTML5-Canvas & Poly Haven PBR World Builder for 'In This Town: The Blind Cat Summoner Prince (Part 1)'
// Generates high-detail medieval-fantasy buildings (HTML-baked facades + normal-mapped PBR roofs/stone),
// real 3-angle Poly Haven photographic pine & leafy trees, volumetric sunbeams, and a 3-layer
// HTML-Canvas animated 3D Waterfall with wet-moss cliff lip, splashing pebbles, and rising mist!

import * as THREE from 'three';
import { deg, hash01 } from './anim_engine.js';

// =============================================================================
// 1. POLY HAVEN REAL SKY (day.hdr) + PHOTOGRAPHIC 3-ANGLE FOREST TREES LOADER
// =============================================================================

export async function loadSuiteNature(texLoader) {
  const nature = { trees: {}, sky: null };
  try {
    const meta = await (await fetch('/suite-tex/trees/trees.json')).json();
    await Promise.all(Object.entries(meta).map(async ([k, m]) => {
      const maps = await Promise.all([...Array(m.views)].map((_, i) =>
        texLoader.loadAsync(`/suite-tex/trees/${k}-${i}.png`).then((t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 8;
          return t;
        })
      ));
      nature.trees[k] = { ...m, maps };
    }));
  } catch (e) {
    console.warn('[Nature] Photo trees fallback:', e);
  }
  try {
    let LoaderCls = null;
    try { LoaderCls = (await import('three/addons/loaders/RGBELoader.js')).RGBELoader; } catch {}
    if (!LoaderCls) { try { LoaderCls = (await import('three/addons/loaders/HDRLoader.js')).HDRLoader; } catch {} }
    if (LoaderCls) {
      const hdr = await new LoaderCls().loadAsync('/suite-tex/sky/day.hdr');
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      nature.sky = hdr;
    }
  } catch (e) {
    console.warn('[Nature] HDR sky fallback:', e);
  }
  return nature;
}

/** Real 3-Angle Poly Haven Photographic Tree (full 360-degree canopy + shadow casting!) */
export function makePhotoTree(nature, kind, x, z, height = 16, tint = '#ffffff', turn = 0, baseY = 0) {
  const P = nature.trees[kind];
  if (!P) {
    // Fallback layered pine if tree atlas unavailable
    const g = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, height * 0.4, 8), new THREE.MeshStandardMaterial({ color: '#5c3c24' }));
    tr.position.y = height * 0.2; g.add(tr);
    const c = new THREE.Mesh(new THREE.ConeGeometry(height * 0.24, height * 0.72, 8), new THREE.MeshStandardMaterial({ color: '#2b5e36' }));
    c.position.y = height * 0.64; g.add(c);
    g.position.set(x, baseY, z);
    return g;
  }
  const g = new THREE.Group();
  const k = height / P.size[1];
  const w = P.half * 2 * k;
  const cy = (P.center[1] - P.base) * k;
  P.maps.forEach((map, i) => {
    const mat = new THREE.MeshStandardMaterial({
      map, color: tint, alphaTest: 0.42, side: THREE.DoubleSide,
      roughness: 0.92, metalness: 0.0,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, w), mat);
    q.position.y = cy;
    q.rotation.y = turn + (i * Math.PI) / P.maps.length;
    q.castShadow = true;
    q.receiveShadow = true;
    q.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42,
    });
    g.add(q);
  });
  g.position.set(x, baseY, z);
  return g;
}

// =============================================================================
// 2. HTML5 CANVAS PROCEDURAL ARCHITECTURE & WATERFALL TEXTURE BAKERS
// =============================================================================

/** Bake crisp medieval-fantasy cottage façade via HTML5 Canvas2D (timber framing, windows, shutters, flowers!) */
function bakeMedievalFacadeTex(wallHex = '#f2e8d4', timberHex = '#4e3120', shutterHex = '#2c587a', warmGlow = true) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');

  // Textured plaster/stone base
  g.fillStyle = wallHex;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const x = hash01(i * 13) * 512, y = hash01(i * 29 + 7) * 512;
    g.fillStyle = i % 2 === 0 ? 'rgba(110,88,66,0.06)' : 'rgba(255,255,255,0.08)';
    g.fillRect(x, y, 10 + hash01(i * 5) * 16, 4 + hash01(i * 3) * 6);
  }

  // Stone foundation masonry band at bottom
  g.fillStyle = '#7e838c';
  g.fillRect(0, 412, 512, 100);
  g.strokeStyle = '#525760'; g.lineWidth = 4;
  for (let row = 0; row < 3; row++) {
    const y = 412 + row * 34;
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
    for (let col = 0; col < 8; col++) {
      const bx = col * 68 + (row % 2) * 34;
      g.beginPath(); g.moveTo(bx, y); g.lineTo(bx, y + 34); g.stroke();
    }
  }

  // Dark oak half-timber frame beams + diagonal medieval X-braces
  g.fillStyle = timberHex;
  g.fillRect(0, 0, 512, 22);
  g.fillRect(0, 228, 512, 24);
  g.fillRect(0, 402, 512, 18);
  for (const bx of [0, 164, 330, 490]) g.fillRect(bx, 0, 22, 420);

  g.strokeStyle = timberHex; g.lineWidth = 14;
  g.beginPath();
  g.moveTo(20, 248); g.lineTo(166, 404);
  g.moveTo(492, 248); g.lineTo(348, 404);
  g.moveTo(20, 22); g.lineTo(166, 232);
  g.moveTo(492, 22); g.lineTo(348, 232);
  g.stroke();

  // Upper glowing mullioned medieval windows + shutters + flowerboxes!
  const drawWindow = (cx, cy, w, h) => {
    // Wooden shutters
    g.fillStyle = shutterHex;
    g.fillRect(cx - w / 2 - 22, cy - h / 2, 20, h);
    g.fillRect(cx + w / 2 + 2, cy - h / 2, 20, h);
    // Warm amber sunlit/candlelit glass
    const gr = g.createLinearGradient(cx, cy - h / 2, cx, cy + h / 2);
    if (warmGlow) {
      gr.addColorStop(0, '#ffe998'); gr.addColorStop(1, '#e8963c');
    } else {
      gr.addColorStop(0, '#8cc4e8'); gr.addColorStop(1, '#3b6288');
    }
    g.fillStyle = gr;
    g.fillRect(cx - w / 2, cy - h / 2, w, h);
    // Leaded diamond/grid mullions
    g.strokeStyle = '#382214'; g.lineWidth = 6;
    g.strokeRect(cx - w / 2, cy - h / 2, w, h);
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx, cy - h / 2); g.lineTo(cx, cy + h / 2);
    g.moveTo(cx - w / 2, cy); g.lineTo(cx + w / 2, cy);
    g.stroke();
    // Wooden flowerbox + bright blossoms
    g.fillStyle = '#5a3822';
    g.fillRect(cx - w / 2 - 8, cy + h / 2 + 2, w + 16, 16);
    for (let f = 0; f < 6; f++) {
      g.fillStyle = f % 2 === 0 ? '#ff587a' : '#ffd84d';
      g.beginPath();
      g.arc(cx - w / 2 + 6 + f * ((w - 12) / 5), cy + h / 2 - 2, 7, 0, Math.PI * 2);
      g.fill();
    }
  };
  drawWindow(94, 126, 74, 92);
  drawWindow(256, 126, 74, 92);
  drawWindow(418, 126, 74, 92);
  drawWindow(94, 326, 68, 78);
  drawWindow(418, 326, 68, 78);

  // Arched oak front door center bottom!
  g.fillStyle = '#4a2b18';
  g.beginPath();
  g.arc(256, 360, 44, Math.PI, 0);
  g.lineTo(300, 512); g.lineTo(212, 512); g.closePath();
  g.fill();
  g.strokeStyle = '#2a160c'; g.lineWidth = 6; g.stroke();
  g.fillStyle = '#f2c444';
  g.beginPath(); g.arc(284, 434, 6, 0, Math.PI * 2); g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Bake glowing Gothic Stained-Glass Window via HTML5 Canvas2D for the Royal Throne Hall! */
function bakeStainedGlassTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#3a247a'); gr.addColorStop(0.45, '#7c3298'); gr.addColorStop(1, '#24488c');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  // Golden rose emblem + crown motif
  g.strokeStyle = '#181020'; g.lineWidth = 8;
  for (let y = 64; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  for (const x of [64, 128, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
  g.fillStyle = '#ffd24d';
  g.beginPath(); g.arc(128, 138, 62, 0, Math.PI * 2); g.fill();
  g.stroke();
  g.fillStyle = '#ff4468';
  g.beginPath(); g.arc(128, 138, 34, 0, Math.PI * 2); g.fill();
  g.strokeRect(6, 6, 244, 500);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Bake Seamless Vertically-Tileable HTML5 Canvas Waterfall Cascade Textures! */
function bakeWaterfallTex(isFoam = false) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  if (!isFoam) {
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, '#1e6e94'); gr.addColorStop(0.25, '#3aa8cc');
    gr.addColorStop(0.5, '#6ce2f8'); gr.addColorStop(0.75, '#369ec4'); gr.addColorStop(1, '#1a648a');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  } else {
    g.clearRect(0, 0, 512, 512);
  }
  // Vertical rushing streaks wrapped seamlessly across y=0..512!
  const count = isFoam ? 150 : 190;
  for (let i = 0; i < count; i++) {
    const x = hash01(i * 19 + (isFoam ? 3 : 1)) * 512;
    const y = hash01(i * 31 + 11) * 512;
    const w = (isFoam ? 3 : 5) + hash01(i * 7) * (isFoam ? 16 : 24);
    const h = 75 + hash01(i * 23) * 185;
    const a = isFoam ? (0.28 + hash01(i * 13) * 0.55) : (0.14 + hash01(i * 13) * 0.34);
    const col = isFoam
      ? `rgba(242, 252, 255, ${a})`
      : (i % 3 === 0 ? `rgba(215, 248, 255, ${a})` : `rgba(18, 92, 128, ${a})`);
    g.fillStyle = col;
    for (const dy of [-512, 0, 512]) {
      g.beginPath();
      g.roundRect(x, y + dy, w, h, w * 0.5);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// =============================================================================
// 3. WORLD 1: ROYAL TOWN (AERIAL DRONE SHOT) + CASTLE COURTYARD + THRONE HALL + GATE
// =============================================================================

export function buildRoyalTownAndCastleSet(loadPBR, nature, kingPortraitTex) {
  const grp = new THREE.Group();

  // Lush rolling green valley floor + cobblestone avenues
  const valley = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({
      map: loadPBR('grass.jpg', 28, 28), normalMap: loadPBR('grass_n.jpg', 28, 28),
      color: '#548c4c', roughness: 0.90,
    })
  );
  valley.rotation.x = -Math.PI / 2; valley.position.y = -0.04; valley.receiveShadow = true; grp.add(valley);

  const cobbleMat = new THREE.MeshStandardMaterial({
    map: loadPBR('cobble.jpg', 12, 18), normalMap: loadPBR('cobble_n.jpg', 12, 18),
    color: '#c8d0dc', roughness: 0.62,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: loadPBR('stone.jpg', 4, 3), normalMap: loadPBR('stone_n.jpg', 4, 3),
    color: '#c6ccd6', roughness: 0.68,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f4c034', roughness: 0.24, metalness: 0.82 });
  const velvetMat = new THREE.MeshStandardMaterial({ map: loadPBR('fabric.jpg', 2, 6), color: '#a81d34', roughness: 0.82 });
  const darkIron = new THREE.MeshStandardMaterial({ color: '#262b38', roughness: 0.42, metalness: 0.78 });

  // Main Grand Cobblestone Boulevard leading from Town Square (z=48) into Castle Courtyard (z=-14)
  const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.08, 66), cobbleMat);
  mainRoad.position.set(0, 0.02, 17); mainRoad.receiveShadow = true; grp.add(mainRoad);
  const crossRoad = new THREE.Mesh(new THREE.BoxGeometry(52, 0.07, 7.5), cobbleMat);
  crossRoad.position.set(0, 0.015, 24); crossRoad.receiveShadow = true; grp.add(crossRoad);
  const plazaDisk = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.8, 0.10, 28), cobbleMat);
  plazaDisk.position.set(0, 0.03, 24); plazaDisk.receiveShadow = true; grp.add(plazaDisk);

  // Central Animated Town Water Fountain (z=24 — centerpiece for the Drone Flyover!)
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.85, 12), stoneMat);
  fBase.position.set(0, 0.425, 24); fBase.castShadow = true; fBase.receiveShadow = true; grp.add(fBase);
  const fWater = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 2.85, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: '#4ad4f2', roughness: 0.15, metalness: 0.2, emissive: '#14627c', emissiveIntensity: 0.3 })
  );
  fWater.position.set(0, 0.78, 24); grp.add(fWater);
  const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 2.6, 12), stoneMat);
  fCol.position.set(0, 1.85, 24); fCol.castShadow = true; grp.add(fCol);
  const fTopBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.55, 0.45, 12), stoneMat);
  fTopBowl.position.set(0, 2.95, 24); grp.add(fTopBowl);
  const fJet = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.5, 10),
    new THREE.MeshBasicMaterial({ color: '#c4f8ff', transparent: true, opacity: 0.72 })
  );
  fJet.position.set(0, 3.85, 24); grp.add(fJet);

  // 18 Rich HTML-Baked Medieval Cottages & Townhouses Flanking the Boulevard & Square!
  const facades = [
    bakeMedievalFacadeTex('#f3e8d2', '#4c301e', '#2c5b82', true),
    bakeMedievalFacadeTex('#ebd9be', '#3e2416', '#94303e', true),
    bakeMedievalFacadeTex('#e4e0d4', '#4a3525', '#2f6a4f', true),
    bakeMedievalFacadeTex('#f5e1c8', '#563420', '#5a3d7a', true),
  ];
  const roofColors = ['#9c362e', '#325272', '#b85c34', '#2e6850', '#6a3c58'];
  const shingleMap = loadPBR('shingle.jpg', 3, 2);
  const shingleNor = loadPBR('shingle_n.jpg', 3, 2);
  const smokePuffs = [];

  const cottageSpecs = [
    [-8.6, 36, 5.8, 5.4, 5.2, deg(8)], [8.6, 36, 6.0, 5.8, 5.2, deg(-8)],
    [-9.8, 29, 5.8, 5.2, 5.0, deg(16)], [9.8, 29, 5.8, 5.6, 5.0, deg(-16)],
    [-11.8, 22, 6.2, 6.0, 5.4, deg(82)], [11.8, 22, 6.2, 5.6, 5.4, deg(-82)],
    [-9.2, 14.5, 5.8, 5.8, 5.2, deg(12)], [9.2, 14.5, 5.8, 6.2, 5.2, deg(-12)],
    [-16.2, 33, 6.4, 6.4, 5.6, deg(20)], [16.2, 33, 6.4, 6.0, 5.6, deg(-20)],
    [-17.2, 18, 6.2, 5.6, 5.2, deg(12)], [17.2, 18, 6.2, 5.8, 5.2, deg(-12)],
    [-15.5, 42, 6.2, 5.4, 5.0, deg(-10)], [15.5, 42, 6.2, 5.6, 5.0, deg(10)],
    [-8.4, 44, 5.6, 5.0, 4.8, deg(4)], [8.4, 44, 5.6, 5.2, 4.8, deg(-4)],
    [-19.5, 25, 6.0, 5.6, 5.2, deg(90)], [19.5, 25, 6.0, 5.6, 5.2, deg(-90)],
  ];

  cottageSpecs.forEach(([cx, cz, cw, ch, cd, rot], idx) => {
    const house = new THREE.Group();
    house.position.set(cx, 0, cz);
    house.rotation.y = rot;
    const fMat = new THREE.MeshStandardMaterial({ map: facades[idx % facades.length], roughness: 0.78 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), fMat);
    body.position.y = ch / 2; body.castShadow = true; body.receiveShadow = true; house.add(body);

    // Pitched 4-sided shingled medieval roof!
    const rMat = new THREE.MeshStandardMaterial({
      map: shingleMap, normalMap: shingleNor,
      color: roofColors[idx % roofColors.length], roughness: 0.74,
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(cw, cd) * 0.78, ch * 0.58, 4), rMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = ch + ch * 0.28;
    roof.castShadow = true;
    house.add(roof);

    // Brick chimney + animated smoke wisp on alternating houses
    const chim = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 2.2, 0.85),
      new THREE.MeshStandardMaterial({ map: loadPBR('brick.jpg', 1, 2), color: '#a86452', roughness: 0.85 })
    );
    chim.position.set(cw * 0.26, ch + ch * 0.34, -cd * 0.18);
    house.add(chim);
    if (idx % 3 === 0) {
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.42, 1),
        new THREE.MeshStandardMaterial({ color: '#eceef4', transparent: true, opacity: 0.45, roughness: 1.0 })
      );
      puff.userData = { base: [cx + cw * 0.24, ch + ch * 0.55, cz], phase: idx * 1.1 };
      grp.add(puff);
      smokePuffs.push(puff);
    }
    grp.add(house);
  });

  // 4 Colorful Striped Medieval Market Stalls Around Town Square (z=18..30)
  const stallPos = [[-6.8, 28, deg(24)], [6.8, 28, deg(-24)], [-6.8, 19.5, deg(-22)], [6.8, 19.5, deg(22)]];
  const awningCols = ['#d93848', '#2a68b8', '#e69824', '#2c9468'];
  stallPos.forEach(([sx, sz, rot], idx) => {
    const st = new THREE.Group();
    st.position.set(sx, 0, sz); st.rotation.y = rot;
    const wood = new THREE.MeshStandardMaterial({ map: loadPBR('wood.jpg', 1, 1), color: '#8a5c38', roughness: 0.82 });
    const ctr = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 1.5), wood);
    ctr.position.y = 0.525; ctr.castShadow = true; st.add(ctr);
    for (const px of [-1.45, 1.45]) for (const pz of [-0.65, 0.65]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 6), wood);
      p.position.set(px, 1.35, pz); st.add(p);
    }
    const awn = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.14, 2.0),
      new THREE.MeshStandardMaterial({ color: awningCols[idx], roughness: 0.78 })
    );
    awn.position.set(0, 2.72, 0.1); awn.rotation.x = deg(14); awn.castShadow = true; st.add(awn);
    grp.add(st);
  });

  // Glowing Wrought-Iron Street Lanterns Lining Main Boulevard!
  for (const lz of [12, 20, 28, 36]) {
    for (const lx of [-5.8, 5.8]) {
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 4.2, 8), darkIron);
      lp.position.set(lx, 2.1, lz); grp.add(lp);
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), new THREE.MeshBasicMaterial({ color: '#ffe588' }));
      lamp.position.set(lx, 4.25, lz); grp.add(lamp);
    }
  }

  // 34 Real Poly Haven Photographic Fir & Leafy Trees Ringing the Royal Town Valley!
  const treeKinds = ['fir_a', 'fir_b', 'fir_c', 'island_tree_01'];
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    const rad = 28 + hash01(i * 11 + 3) * 20;
    const tx = Math.cos(a) * rad;
    const tz = 22 + Math.sin(a) * rad * 0.9;
    if (tz < 6 && Math.abs(tx) < 16) continue; // Keep castle sightline crystal clear!
    const h = 11 + hash01(i * 7) * 9;
    const k = treeKinds[i % treeKinds.length];
    grp.add(makePhotoTree(nature, k, tx, tz, h, '#e8f4e4', hash01(i * 17) * 6.28, 0));
  }

  // =========================================================================
  // ROYAL CASTLE COURTYARD, THRONE HALL & ANIMATED IRON FOREST GATE (z = -14..+10)
  // =========================================================================
  const courtyard = new THREE.Mesh(new THREE.BoxGeometry(20, 0.12, 24), cobbleMat);
  courtyard.position.set(0, 0.04, -2); courtyard.receiveShadow = true; grp.add(courtyard);

  const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 19.0), velvetMat);
  carpet.position.set(0, 0.11, -1.5); carpet.receiveShadow = true; grp.add(carpet);
  for (const sx of [-1.85, 1.85]) {
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 19.0), goldMat);
    tr.position.set(sx, 0.115, -1.5); grp.add(tr);
  }

  // Castle Stone Curtain Walls & Twin Towering Spires!
  for (const sx of [-9.5, 9.5]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 9.2, 22), stoneMat);
    wall.position.set(sx, 4.6, -2); wall.castShadow = true; wall.receiveShadow = true; grp.add(wall);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 15.5, 14), stoneMat);
    tower.position.set(sx, 7.75, -11.5); tower.castShadow = true; grp.add(tower);
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(2.7, 6.8, 12),
      new THREE.MeshStandardMaterial({ color: '#2b4a8c', roughness: 0.45, metalness: 0.25 })
    );
    spire.position.set(sx, 18.8, -11.5); spire.castShadow = true; grp.add(spire);
    const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
    fin.position.set(sx, 22.4, -11.5); grp.add(fin);
  }

  // Back Royal Throne Wall + HTML Stained-Glass Windows + Framed Portrait of King Sterling!
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(21, 11.5, 1.8), stoneMat);
  backWall.position.set(0, 5.75, -12.6); backWall.receiveShadow = true; grp.add(backWall);

  const sgTex = bakeStainedGlassTex();
  for (const wx of [-4.6, 4.6]) {
    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 5.8),
      new THREE.MeshBasicMaterial({ map: sgTex })
    );
    win.position.set(wx, 5.6, -11.65); grp.add(win);
  }

  // Framed Golden Royal Portrait of Late King Sterling overlooking the Throne Hall!
  if (kingPortraitTex) {
    const port = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.0, 0.14),
      new THREE.MeshStandardMaterial({ map: kingPortraitTex, roughness: 0.42 })
    );
    port.position.set(0, 6.2, -11.58);
    grp.add(port);
  }

  // Stepped Throne Dais & King Sterling's Empty Golden Throne (z = -9.6)
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.45, 4.6), stoneMat);
  step1.position.set(0, 0.28, -9.2); step1.receiveShadow = true; grp.add(step1);
  const throne = new THREE.Group();
  throne.position.set(0, 0.50, -10.2);
  const tSeat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.75, 1.5), goldMat);
  tSeat.position.y = 0.375; tSeat.castShadow = true; throne.add(tSeat);
  const tBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.3, 0.32), goldMat);
  tBack.position.set(0, 2.0, -0.62); tBack.castShadow = true; throne.add(tBack);
  const tVelv = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.14), velvetMat);
  tVelv.position.set(0, 1.95, -0.44); throne.add(tVelv);
  grp.add(throne);

  // Velvet Crown Pedestal (right beside the throne for Scene 4 betrayal!)
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.60, 1.15, 14), stoneMat);
  ped.position.set(2.1, 0.92, -8.8); ped.castShadow = true; grp.add(ped);
  const pedCush = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.76), velvetMat);
  pedCush.position.set(2.1, 1.56, -8.8); grp.add(pedCush);

  // Grand Wrought-Iron Castle Gate Archway at z = 9.5 (separates Castle Courtyard & Town / Forest Trail!)
  for (const sx of [-4.4, 4.4]) {
    const gp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.6, 2.0), stoneMat);
    gp.position.set(sx, 3.8, 9.5); gp.castShadow = true; grp.add(gp);
  }
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.8, 2.0), stoneMat);
  archTop.position.set(0, 7.8, 9.5); grp.add(archTop);

  // Swing-open Iron Gate Leaves
  const gateL = new THREE.Group(); gateL.position.set(-3.4, 0, 9.5);
  const gateR = new THREE.Group(); gateR.position.set(3.4, 0, 9.5);
  for (let i = 0; i < 6; i++) {
    const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.2, 6), darkIron);
    barL.position.set(0.35 + i * 0.56, 3.1, 0); gateL.add(barL);
    const barR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.2, 6), darkIron);
    barR.position.set(-0.35 - i * 0.56, 3.1, 0); gateR.add(barR);
  }
  grp.add(gateL, gateR);

  return {
    group: grp,
    crownPedPos: [2.1, 1.80, -8.8],
    updateTown(t, gateOpen = 0.0) {
      fJet.scale.set(1 + Math.sin(t * 9) * 0.08, 0.9 + Math.sin(t * 7) * 0.14, 1 + Math.cos(t * 9) * 0.08);
      gateL.rotation.y = -gateOpen * deg(78);
      gateR.rotation.y = gateOpen * deg(78);
      for (const p of smokePuffs) {
        const u = ((t * 0.35 + p.userData.phase) % 1);
        const b = p.userData.base;
        p.position.set(b[0] + Math.sin(t + p.userData.phase) * 0.45, b[1] + u * 3.8, b[2] + u * 0.8);
        p.scale.setScalar(0.5 + u * 1.9);
        p.material.opacity = (1 - u) * 0.42;
      }
    },
  };
}

// =============================================================================
// 4. WORLD 2: HIGH-QUALITY DEEP POLY HAVEN FOREST + THUNDER FALLS WATERFALL GORGE (x = 180)
// =============================================================================

export function buildForestWaterfallSet(loadPBR, nature) {
  const grp = new THREE.Group();
  grp.position.set(180, 0, 0);

  // Rolling mossy forest ground (stops cleanly at z = -10.8 where Thunder Falls cliff drops 28 units!)
  const forestGround = new THREE.Mesh(
    new THREE.BoxGeometry(92, 2.0, 56),
    new THREE.MeshStandardMaterial({
      map: loadPBR('grass.jpg', 18, 12), normalMap: loadPBR('grass_n.jpg', 18, 12),
      color: '#3c6e3b', roughness: 0.92,
    })
  );
  forestGround.position.set(0, -1.0, 17.2); // North edge sits EXACTLY at z = -10.8!
  forestGround.receiveShadow = true;
  grp.add(forestGround);

  // Winding worn dirt forest trail leading straight toward the Thunder Falls cliff clearing!
  const trailMat = new THREE.MeshStandardMaterial({
    map: loadPBR('sand.jpg', 3, 12), normalMap: loadPBR('sand_n.jpg', 3, 12),
    color: '#786248', roughness: 0.94,
  });
  const trail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.06, 36), trailMat);
  trail.position.set(0, 0.03, 7.4); // Ends right near z = -10.6!
  trail.receiveShadow = true;
  grp.add(trail);

  // Slick glistening dark-emerald WET MOSS PATCH right at the dangerous Thunder Falls cliff lip (z = -10.2)!
  const wetMoss = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.5, 0.08, 16),
    new THREE.MeshStandardMaterial({
      color: '#1b5c34', roughness: 0.14, metalness: 0.12, // Shiny wet sheen!
      emissive: '#0a2818', emissiveIntensity: 0.35,
    })
  );
  wetMoss.position.set(0.0, 0.05, -9.85);
  wetMoss.receiveShadow = true;
  grp.add(wetMoss);

  // 76 REAL 3-ANGLE POLY HAVEN PHOTOGRAPHIC PINE & LEAFY FOREST TREES!
  const fKinds = ['fir_a', 'fir_b', 'fir_c', 'island_tree_01'];
  for (let i = 0; i < 76; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const fx = side * (3.9 + hash01(i * 13 + 1) * 26.0);
    const fz = -9.5 + hash01(i * 19 + 5) * 44.0;
    // Keep narrow clearing open around battle zone (|x| < 5.2, z in -10..6) so camera never hits a tree trunk!
    if (Math.abs(fx) < 5.6 && fz < 9.5 && fz > -10.5) continue;
    const h = 13 + hash01(i * 7 + 3) * 12;
    const tint = i % 3 === 0 ? '#b8dec4' : (i % 3 === 1 ? '#d2ebd0' : '#9ac4aa');
    grp.add(makePhotoTree(nature, fKinds[i % fKinds.length], fx, fz, h, tint, hash01(i * 23) * 6.28, 0));
  }
  // Distant misty pine silhouettes across the far canyon gorge behind the waterfall (z = -38..-52)!
  for (let i = 0; i < 18; i++) {
    const tx = -26 + i * 3.1 + (hash01(i * 9) - 0.5) * 1.5;
    const tz = -38 - hash01(i * 17) * 10;
    grp.add(makePhotoTree(nature, fKinds[i % 3], tx, tz, 22 + hash01(i * 5) * 8, '#6a96a6', hash01(i) * 6.28, -4));
  }

  // Mossy Granite Forest Boulders (including Ninja Cat's Parkour Vault Boulder at local (-2.85, 0, -1.8)!)
  const rockMat = new THREE.MeshStandardMaterial({
    map: loadPBR('stone.jpg', 2, 2), normalMap: loadPBR('stone_n.jpg', 2, 2),
    color: '#5a6864', roughness: 0.86,
  });
  const vaultBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.32, 1), rockMat);
  vaultBoulder.scale.set(1.15, 0.92, 1.0);
  vaultBoulder.position.set(-2.85, 0.95, -1.8);
  vaultBoulder.castShadow = true; vaultBoulder.receiveShadow = true;
  grp.add(vaultBoulder);

  for (let i = 0; i < 16; i++) {
    const s = i % 2 === 0 ? -1 : 1;
    const bx = s * (4.4 + hash01(i * 11) * 9.5);
    const bz = -8.2 + hash01(i * 17) * 28.0;
    const r = 0.65 + hash01(i * 7) * 1.15;
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), rockMat);
    b.position.set(bx, r * 0.55, bz);
    b.rotation.set(hash01(i) * 3, hash01(i + 5) * 3, 0);
    b.castShadow = true; b.receiveShadow = true;
    grp.add(b);
  }

  // 28 Sculpted 3D Forest Fern Rosettes & Fallen Moss Log
  const fernMat = new THREE.MeshStandardMaterial({ color: '#3b8c44', roughness: 0.78, side: THREE.DoubleSide });
  for (let i = 0; i < 28; i++) {
    const s = i % 2 === 0 ? -1 : 1;
    const fx = s * (2.6 + hash01(i * 19) * 8.5);
    const fz = -9.2 + hash01(i * 23) * 28.0;
    const fg = new THREE.Group();
    fg.position.set(fx, 0.05, fz);
    for (let lf = 0; lf < 5; lf++) {
      const a = (lf / 5) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 4), fernMat);
      frond.rotation.z = deg(62);
      frond.rotation.y = a;
      frond.position.set(Math.cos(a) * 0.35, 0.22, Math.sin(a) * 0.35);
      fg.add(frond);
    }
    grp.add(fg);
  }

  // Volumetric Diagonal Sunbeam God-Rays Piercing the Tall Pine Canopy!
  const rayMat = new THREE.MeshBasicMaterial({
    color: '#d8ffd8', transparent: true, opacity: 0.09,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (let i = 0; i < 6; i++) {
    const ray = new THREE.Mesh(new THREE.ConeGeometry(2.6, 22, 10, 1, true), rayMat);
    ray.position.set(-7 + i * 3.0, 9.5, -5 + (i % 3) * 7.5);
    ray.rotation.z = deg(-18);
    grp.add(ray);
  }

  // Drifting Sunlit Forest Leaves / Pollen Motes
  const motes = [];
  const moteMat = new THREE.MeshBasicMaterial({ color: '#d8ff98', transparent: true, opacity: 0.72 });
  for (let i = 0; i < 32; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), moteMat);
    m.userData = {
      x0: (hash01(i * 11) - 0.5) * 14,
      y0: 0.6 + hash01(i * 13) * 5.2,
      z0: -10 + hash01(i * 17) * 26,
      ph: hash01(i * 29) * 6.28,
    };
    grp.add(m);
    motes.push(m);
  }

  // =========================================================================
  // THUNDER FALLS — CARVED GRANITE CLIFF + 3-LAYER HTML-CANVAS 3D WATERFALL!
  // =========================================================================
  const cliffMat = new THREE.MeshStandardMaterial({
    map: loadPBR('stone.jpg', 6, 8), normalMap: loadPBR('stone_n.jpg', 6, 8),
    color: '#3d4854', roughness: 0.72,
  });
  // Sheer vertical granite cliff face plunging 28 units down from z = -10.8!
  const cliffWall = new THREE.Mesh(new THREE.BoxGeometry(64, 30, 4.5), cliffMat);
  cliffWall.position.set(0, -15.0, -12.8);
  cliffWall.receiveShadow = true;
  grp.add(cliffWall);

  // Flanking craggy rock walls set WIDE at x = +-12.8 so waterfall gorge camera has 100% panoramic clearance!
  for (const sx of [-12.8, 12.8]) {
    const crag = new THREE.Mesh(new THREE.BoxGeometry(10, 32, 6.2), cliffMat);
    crag.position.set(sx, -13.5, -13.4);
    crag.rotation.y = sx > 0 ? deg(-12) : deg(12);
    grp.add(crag);
  }

  // Animated HTML5 Canvas Water Textures (Core Cascade + Frothy Spray Veil!)
  const wfCoreTex = bakeWaterfallTex(false);
  wfCoreTex.repeat.set(2.2, 2.8);
  const wfFoamTex = bakeWaterfallTex(true);
  wfFoamTex.repeat.set(2.4, 3.2);

  // Upper Rushing River Rapids feeding cleanly behind the wet moss lip (z = -10.8..-15.4)!
  const riverTop = new THREE.Mesh(
    new THREE.PlaneGeometry(13.0, 4.8),
    new THREE.MeshStandardMaterial({
      map: wfCoreTex, roughness: 0.18, metalness: 0.15,
      emissive: '#1e6e94', emissiveIntensity: 0.25,
    })
  );
  riverTop.rotation.x = -Math.PI / 2;
  riverTop.position.set(0, 0.08, -13.2);
  grp.add(riverTop);

  // Layer 1: Main Curved 3D Waterfall Curtain plunging 28 units down!
  const wfCoreMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 29.0, 8, 12),
    new THREE.MeshStandardMaterial({
      map: wfCoreTex, roughness: 0.20, metalness: 0.12,
      emissive: '#2284a8', emissiveIntensity: 0.32, side: THREE.DoubleSide,
    })
  );
  wfCoreMesh.position.set(0, -14.2, -15.2);
  grp.add(wfCoreMesh);

  // Layer 2: Faster Outer Frothy Foam Veil cascading slightly forward!
  const wfFoamMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(11.8, 29.5),
    new THREE.MeshBasicMaterial({
      map: wfFoamTex, transparent: true, opacity: 0.84,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    })
  );
  wfFoamMesh.position.set(0, -14.2, -15.65);
  grp.add(wfFoamMesh);

  // Churning Plunge Pool Canyon Floor at y = -28
  const gorgePool = new THREE.Mesh(
    new THREE.PlaneGeometry(75, 48),
    new THREE.MeshStandardMaterial({ color: '#1b5a78', roughness: 0.22, emissive: '#0c3044', emissiveIntensity: 0.35 })
  );
  gorgePool.rotation.x = -Math.PI / 2;
  gorgePool.position.set(0, -28.0, -28.0);
  grp.add(gorgePool);

  // Layer 3: 34 Rising, Swirling Billowing Waterfall Mist Plumes!
  const mistPlumes = [];
  const mistGeo = new THREE.IcosahedronGeometry(1.45, 1);
  for (let i = 0; i < 34; i++) {
    const m = new THREE.Mesh(
      mistGeo,
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#dff8ff' : '#a8e6f8',
        transparent: true, opacity: 0.34, depthWrite: false,
      })
    );
    m.userData = {
      x: (hash01(i * 13) - 0.5) * 13.5,
      yBase: -24 + hash01(i * 17) * 20,
      z: -15.4 - hash01(i * 7) * 5.5,
      ph: hash01(i * 23),
      sc: 0.9 + hash01(i * 29) * 1.9,
    };
    grp.add(m);
    mistPlumes.push(m);
  }

  return {
    group: grp,
    vaultBoulderTopWorld: [180 - 2.85, 2.02, -1.8],
    cliffEdgeWorld: [180.0, 0.05, -10.2],
    updateForestWaterfall(t) {
      // Smooth continuous waterfall flow (scrolling vertically DOWNWARD!)
      wfCoreTex.offset.y = (t * 1.55) % 1;
      wfFoamTex.offset.y = (t * 2.25) % 1;
      wfFoamTex.offset.x = Math.sin(t * 2.1) * 0.03;

      for (const p of mistPlumes) {
        const u = (t * 0.38 + p.userData.ph) % 1;
        p.position.set(
          p.userData.x + Math.sin(t * 1.6 + p.userData.ph * 6.28) * 0.85,
          p.userData.yBase + u * 8.5,
          p.userData.z - u * 2.4
        );
        p.scale.setScalar(p.userData.sc * (0.7 + u * 1.25));
        p.material.opacity = Math.sin(u * Math.PI) * 0.34;
      }

      for (const m of motes) {
        m.position.set(
          m.userData.x0 + Math.sin(t * 0.9 + m.userData.ph) * 0.8,
          m.userData.y0 + Math.cos(t * 1.1 + m.userData.ph) * 0.45,
          m.userData.z0 + Math.sin(t * 0.7 + m.userData.ph) * 0.6
        );
      }
    },
  };
}
