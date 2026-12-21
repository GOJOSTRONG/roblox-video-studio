// HTML5-Canvas & Poly Haven PBR Multi-World Builder for 'In This Town: The Blind Cat Summoner Prince (Part 2)'
// 4 Distinct Performance-Culled Worlds:
//   World 1 (x=0):   Thunder Falls Upper Recap Cliff + Roaring 3-Layer Waterfall & Rocky Basin Shore
//   World 2 (x=90):  Spacious Hidden Valley Timber Shelter (crackling stone fireplace, cot, beam & door for 1-by-1 cats!)
//   World 3 (x=180): Sunlit Awakening Canyon (Poly Haven fog-lit pines, carved Cat Summoner monoliths, shatterable pine stump!)
//   World 4 (x=270): Coronation Night Royal Plaza (starlit night dome, 42 floating sky lanterns, candlelit cottages, grand stage & archway!)

import * as THREE from 'three';
import { deg, hash01, clamp } from './anim_engine.js';
import { evalBallisticBounce } from './physics_anim.js';

// =============================================================================
// 1. POLY HAVEN REAL SKY (day.hdr) + FAST FOG-LIT PHOTOGRAPHIC TREES LOADER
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

export function makePhotoTree(nature, kind, x, z, height = 16, tint = '#ffffff', turn = 0, baseY = 0) {
  const P = nature.trees[kind];
  if (!P) {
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
    const mat = new THREE.MeshBasicMaterial({
      map, color: tint, alphaTest: 0.45, side: THREE.DoubleSide, fog: true,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, w), mat);
    q.position.y = cy;
    q.rotation.y = turn + (i * Math.PI) / P.maps.length;
    g.add(q);
  });
  g.position.set(x, baseY, z);
  return g;
}

// =============================================================================
// 2. HTML5 CANVAS PROCEDURAL TEXTURE BAKERS (Waterfall, Logs, Night Sky, Cottages)
// =============================================================================

function bakeWaterfallTex(isFoam = false) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  if (!isFoam) {
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, '#1c6b92'); gr.addColorStop(0.25, '#3aa8cc');
    gr.addColorStop(0.5, '#72e6fc'); gr.addColorStop(0.75, '#349ac2'); gr.addColorStop(1, '#1a648a');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  } else {
    g.clearRect(0, 0, 512, 512);
  }
  const count = isFoam ? 150 : 190;
  for (let i = 0; i < count; i++) {
    const x = hash01(i * 19 + (isFoam ? 3 : 1)) * 512;
    const y = hash01(i * 31 + 11) * 512;
    const w = (isFoam ? 3 : 5) + hash01(i * 7) * (isFoam ? 16 : 24);
    const h = 75 + hash01(i * 23) * 185;
    const a = isFoam ? (0.28 + hash01(i * 13) * 0.55) : (0.14 + hash01(i * 13) * 0.34);
    g.fillStyle = isFoam
      ? `rgba(242, 252, 255, ${a})`
      : (i % 3 === 0 ? `rgba(218, 250, 255, ${a})` : `rgba(18, 90, 126, ${a})`);
    for (const dy of [-512, 0, 512]) {
      g.beginPath(); g.roundRect(x, y + dy, w, h, w * 0.5); g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function bakeCabinLogWallTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#5a3820'; g.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const gr = g.createLinearGradient(0, y, 0, y + rh);
    gr.addColorStop(0, '#442815');
    gr.addColorStop(0.28, '#8a5934');
    gr.addColorStop(0.60, '#724626');
    gr.addColorStop(0.92, '#3b2110');
    gr.addColorStop(1, '#261409');
    g.fillStyle = gr;
    g.fillRect(0, y, 512, rh);
    for (let s = 0; s < 14; s++) {
      g.fillStyle = s % 2 === 0 ? 'rgba(34,18,8,0.18)' : 'rgba(220,170,118,0.12)';
      g.fillRect(hash01(r * 31 + s * 7) * 420, y + 8 + hash01(r * 11 + s * 13) * (rh - 18), 40 + hash01(s * 17) * 90, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  return tex;
}

function bakeCabinWindowTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#88c4e0'); gr.addColorStop(0.55, '#b8e0ec'); gr.addColorStop(1, '#3c6e54');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  // Misty valley pine silhouettes outside
  g.fillStyle = '#28523e';
  for (const px of [36, 98, 168, 224]) {
    g.beginPath(); g.moveTo(px, 94); g.lineTo(px - 36, 256); g.lineTo(px + 36, 256); g.closePath(); g.fill();
  }
  // Wooden mullions
  g.strokeStyle = '#3f2412'; g.lineWidth = 14;
  g.strokeRect(7, 7, 242, 242);
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function bakeNightFacadeTex(wallHex = '#c8c4d4', timberHex = '#2a1c18', shutterHex = '#1e3a5c') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = wallHex; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#4e5466'; g.fillRect(0, 412, 512, 100);
  g.fillStyle = timberHex;
  g.fillRect(0, 0, 512, 22); g.fillRect(0, 228, 512, 24); g.fillRect(0, 402, 512, 18);
  for (const bx of [0, 164, 330, 490]) g.fillRect(bx, 0, 22, 420);
  const drawWin = (cx, cy, w, h) => {
    g.fillStyle = shutterHex;
    g.fillRect(cx - w / 2 - 20, cy - h / 2, 18, h);
    g.fillRect(cx + w / 2 + 2, cy - h / 2, 18, h);
    const gr = g.createRadialGradient(cx, cy, 8, cx, cy, w);
    gr.addColorStop(0, '#fff4b8'); gr.addColorStop(0.65, '#f6a838'); gr.addColorStop(1, '#c4621e');
    g.fillStyle = gr; g.fillRect(cx - w / 2, cy - h / 2, w, h);
    g.strokeStyle = '#24140c'; g.lineWidth = 6;
    g.strokeRect(cx - w / 2, cy - h / 2, w, h);
    g.beginPath(); g.moveTo(cx, cy - h / 2); g.lineTo(cx, cy + h / 2); g.moveTo(cx - w / 2, cy); g.lineTo(cx + w / 2, cy); g.stroke();
  };
  drawWin(94, 126, 74, 92); drawWin(256, 126, 74, 92); drawWin(418, 126, 74, 92);
  drawWin(94, 326, 68, 78); drawWin(418, 326, 68, 78);
  g.fillStyle = '#361e12';
  g.beginPath(); g.arc(256, 360, 44, Math.PI, 0); g.lineTo(300, 512); g.lineTo(212, 512); g.closePath(); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function bakeNightSkyDomeTex() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#070b1e');
  gr.addColorStop(0.42, '#101d42');
  gr.addColorStop(0.75, '#1d2d5e');
  gr.addColorStop(1, '#263458');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 420; i++) {
    const x = hash01(i * 19 + 3) * 1024;
    const y = hash01(i * 31 + 7) * 320;
    const r = 0.7 + hash01(i * 11) * 1.9;
    g.fillStyle = i % 5 === 0 ? 'rgba(255,232,168,0.9)' : 'rgba(220,238,255,0.85)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // Radiant pale-gold full moon high over the Coronation Castle!
  const mg = g.createRadialGradient(512, 130, 8, 512, 130, 72);
  mg.addColorStop(0, '#fffce8'); mg.addColorStop(0.32, '#ffe9a8'); mg.addColorStop(1, 'rgba(255,220,120,0)');
  g.fillStyle = mg; g.beginPath(); g.arc(512, 130, 72, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function bakeMonolithRuneTex() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#5a646e'; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = '#62f5ff'; g.lineWidth = 8;
  // Ancient Cat Summoner Crest Rune
  g.beginPath(); g.arc(128, 175, 58, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(76, 138); g.lineTo(94, 84); g.lineTo(118, 122); g.stroke();
  g.beginPath(); g.moveTo(180, 138); g.lineTo(162, 84); g.lineTo(138, 122); g.stroke();
  g.strokeStyle = '#ffd84d'; g.lineWidth = 6;
  g.strokeRect(48, 275, 160, 170);
  g.beginPath(); g.moveTo(128, 290); g.lineTo(128, 430); g.moveTo(72, 360); g.lineTo(184, 360); g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =============================================================================
// 3. WORLD 1 (x=0): THUNDER FALLS UPPER RECAP CLIFF + ROCKY BASIN SHORE
// =============================================================================

export function buildThunderBasinSet(loadPBR, nature) {
  const grp = new THREE.Group();
  grp.position.set(0, 0, 0);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: loadPBR('stone.jpg', 5, 5), normalMap: loadPBR('stone_n.jpg', 5, 5),
    color: '#4c5a66', roughness: 0.72,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    map: loadPBR('grass.jpg', 12, 12), normalMap: loadPBR('grass_n.jpg', 12, 12),
    color: '#3f7644', roughness: 0.90,
  });

  // Sheer Canyon Cliff Wall behind the roaring waterfall (y = 0..22, z = -14.5)
  const cliffBack = new THREE.Mesh(new THREE.BoxGeometry(66, 26, 8), stoneMat);
  cliffBack.position.set(0, 11.0, -16.5); cliffBack.receiveShadow = true; grp.add(cliffBack);
  for (const sx of [-15.5, 15.5]) {
    const flank = new THREE.Mesh(new THREE.BoxGeometry(16, 28, 16), stoneMat);
    flank.position.set(sx, 12.5, -10.5); flank.rotation.y = sx > 0 ? deg(-18) : deg(18); grp.add(flank);
  }

  // UPPER CLIFF LIP AT y=20.0, z=-12.5 (Used seamlessly for 's00' PART 1 RECAP Waterfall Plunge!)
  const upperLedge = new THREE.Mesh(new THREE.BoxGeometry(18, 2.0, 12), grassMat);
  upperLedge.position.set(0, 19.0, -18.0); grp.add(upperLedge);
  const wetMossLip = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.6, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: '#1b5c34', roughness: 0.14, metalness: 0.12 })
  );
  wetMossLip.position.set(0, 20.06, -13.0); grp.add(wetMossLip);

  // 3-Layer Animated HTML5 Canvas Waterfall crashing from y=20 down to Basin Pool y=0!
  const wfCoreTex = bakeWaterfallTex(false); wfCoreTex.repeat.set(2.2, 2.4);
  const wfFoamTex = bakeWaterfallTex(true); wfFoamTex.repeat.set(2.4, 2.8);

  const wfCore = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 21.0),
    new THREE.MeshStandardMaterial({ map: wfCoreTex, roughness: 0.18, emissive: '#2284a8', emissiveIntensity: 0.34, side: THREE.DoubleSide })
  );
  wfCore.position.set(0, 10.2, -12.1); grp.add(wfCore);

  const wfFoam = new THREE.Mesh(
    new THREE.PlaneGeometry(12.6, 21.4),
    new THREE.MeshBasicMaterial({ map: wfFoamTex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  wfFoam.position.set(0, 10.2, -11.65); grp.add(wfFoam);

  // Turquoise Rushing River Basin Pool (z = -12..+2.8)
  const poolTex = bakeWaterfallTex(false); poolTex.repeat.set(3.2, 2.0);
  const basinWater = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 22),
    new THREE.MeshStandardMaterial({ map: poolTex, color: '#46c6e4', roughness: 0.14, metalness: 0.18, emissive: '#125a74', emissiveIntensity: 0.28 })
  );
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.set(0, 0.02, -4.2);
  grp.add(basinWater);

  // Rocky Wet River Shore Bank where unconscious Gary washes ashore (z = +2.4..+22)!
  const shoreMat = new THREE.MeshStandardMaterial({
    map: loadPBR('cobble.jpg', 8, 6), normalMap: loadPBR('cobble_n.jpg', 8, 6),
    color: '#7c868a', roughness: 0.38, metalness: 0.10, // Wet glistening shore stones!
  });
  const shoreBank = new THREE.Mesh(new THREE.BoxGeometry(44, 0.50, 22), shoreMat);
  shoreBank.position.set(0, -0.18, 12.6); shoreBank.receiveShadow = true; grp.add(shoreBank);

  // Flat wet landing slate stone right at (0, 0.09, 4.4) where Gary lies cleanly visible!
  const flatRock = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.14, 14), shoreMat);
  flatRock.position.set(0.0, 0.06, 4.4); flatRock.receiveShadow = true; grp.add(flatRock);

  // White lapping shore foam strip along z = 1.9
  const foamStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 1.4),
    new THREE.MeshBasicMaterial({ color: '#e6fbff', transparent: true, opacity: 0.52, depthWrite: false })
  );
  foamStrip.rotation.x = -Math.PI / 2; foamStrip.position.set(0, 0.05, 1.95); grp.add(foamStrip);

  // Framing granite river boulders along left & right edges ONLY (keep center z=3..14 100% clear for camera!)
  for (let i = 0; i < 14; i++) {
    const s = i % 2 === 0 ? -1 : 1;
    const bx = s * (4.4 + hash01(i * 11) * 8.5);
    const bz = -3.0 + hash01(i * 17) * 14.0;
    const r = 0.65 + hash01(i * 7) * 1.15;
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), stoneMat);
    b.position.set(bx, r * 0.45, bz); b.castShadow = true; b.receiveShadow = true; grp.add(b);
  }

  // Poly Haven Fast Fog-Lit Pines Framing Basin Rim & Upper Waterfall Cliff!
  const fKinds = ['fir_a', 'fir_b', 'fir_c', 'island_tree_01'];
  for (let i = 0; i < 24; i++) {
    const s = i % 2 === 0 ? -1 : 1;
    const tx = s * (8.5 + hash01(i * 13) * 16);
    const tz = -14 + hash01(i * 19) * 28;
    const baseY = tz < -10 ? 19.5 : 0;
    grp.add(makePhotoTree(nature, fKinds[i % 4], tx, tz, 13 + hash01(i * 5) * 9, '#b8dec4', hash01(i) * 6.28, baseY));
  }

  // Swirling Billowing Waterfall Mist Plumes at the Basin Base!
  const mistPlumes = [];
  const mistGeo = new THREE.IcosahedronGeometry(1.55, 1);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(
      mistGeo,
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#e4faff' : '#a8e8fa', transparent: true, opacity: 0.34, depthWrite: false })
    );
    m.userData = {
      x: (hash01(i * 13) - 0.5) * 14.0,
      yBase: 0.4 + hash01(i * 17) * 3.5,
      z: -11.2 + hash01(i * 7) * 5.2,
      ph: hash01(i * 23),
      sc: 0.85 + hash01(i * 29) * 1.6,
    };
    grp.add(m);
    mistPlumes.push(m);
  }

  return {
    group: grp,
    updateBasin(t) {
      wfCoreTex.offset.y = (t * 1.65) % 1;
      wfFoamTex.offset.y = (t * 2.35) % 1;
      poolTex.offset.y = -(t * 0.45) % 1;
      foamStrip.position.z = 1.95 + Math.sin(t * 2.8) * 0.22;
      foamStrip.material.opacity = 0.40 + Math.sin(t * 2.8) * 0.14;
      for (const p of mistPlumes) {
        const u = (t * 0.42 + p.userData.ph) % 1;
        p.position.set(p.userData.x + Math.sin(t * 1.6 + p.userData.ph * 6.28) * 0.75, p.userData.yBase + u * 5.8, p.userData.z + u * 2.2);
        p.scale.setScalar(p.userData.sc * (0.7 + u * 1.2));
        p.material.opacity = Math.sin(u * Math.PI) * 0.32;
      }
    },
  };
}

// =============================================================================
// 4. WORLD 2 (x=90): SPACIOUS HIDDEN VALLEY TIMBER SHELTER (UNCLUTTERED 1-BY-1!)
// =============================================================================

export function buildValleyCabinSet(loadPBR) {
  const grp = new THREE.Group();
  grp.position.set(90, 0, 0);

  const logTex = bakeCabinLogWallTex();
  const logMat = new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.80 });
  const floorMat = new THREE.MeshStandardMaterial({
    map: loadPBR('wood.jpg', 6, 5), normalMap: loadPBR('wood_n.jpg', 6, 5),
    color: '#9c6e46', roughness: 0.74,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: loadPBR('stone.jpg', 3, 3), normalMap: loadPBR('stone_n.jpg', 3, 3),
    color: '#7c7e84', roughness: 0.86,
  });
  const beamMat = new THREE.MeshStandardMaterial({ color: '#4c2c16', roughness: 0.82 });

  // Spacious 20x16 Cabin Floor & High Roof (NEVER cramped!)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.25, 16), floorMat);
  floor.position.set(0, -0.125, 0); floor.receiveShadow = true; grp.add(floor);

  // Warm woven hearth rug right in front of the fireplace (for Tactile Sign Language scene!)
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.04, 4.4),
    new THREE.MeshStandardMaterial({ map: loadPBR('fabric.jpg', 2, 2), color: '#8f3a2e', roughness: 0.92 })
  );
  rug.position.set(0.0, 0.02, 0.6); rug.receiveShadow = true; grp.add(rug);

  // Back Wall (z=-7.2), Left Wall (x=-9.4), Right Wall (x=+9.4), Ceiling (y=7.8)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 8.0, 0.6), logMat);
  backWall.position.set(0, 4.0, -7.2); backWall.receiveShadow = true; grp.add(backWall);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.0, 16), logMat);
  leftWall.position.set(-9.4, 4.0, 0); leftWall.receiveShadow = true; grp.add(leftWall);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.0, 16), logMat);
  rightWall.position.set(9.4, 4.0, 0); rightWall.receiveShadow = true; grp.add(rightWall);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 16), beamMat);
  ceiling.position.set(0, 7.8, 0); grp.add(ceiling);

  // Misty Valley Pine Cabin Window on Back-Right Wall (x = 4.2, y = 3.8, z = -6.85)
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.8), new THREE.MeshBasicMaterial({ map: bakeCabinWindowTex() }));
  win.position.set(4.2, 3.8, -6.85); grp.add(win);

  // Crackling Stone Hearth Fireplace on Back-Left Wall (x = -3.4, z = -6.2)
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.6, 1.8), stoneMat);
  chimney.position.set(-3.4, 3.8, -6.2); chimney.castShadow = true; chimney.receiveShadow = true; grp.add(chimney);
  const hearthBox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 0.8), new THREE.MeshStandardMaterial({ color: '#1a1210', roughness: 0.95 }));
  hearthBox.position.set(-3.4, 0.95, -5.25); grp.add(hearthBox);
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.32, 2.2), beamMat);
  mantle.position.set(-3.4, 2.4, -6.0); grp.add(mantle);
  // Firewood logs + Animated 3-cone glowing flames!
  for (const ang of [-0.35, 0.35]) {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.35, 8), beamMat);
    lg.rotation.z = Math.PI / 2; lg.rotation.y = ang; lg.position.set(-3.4, 0.22, -5.12); grp.add(lg);
  }
  const flames = [];
  const fCols = ['#ff5518', '#ff9e24', '#fff078'];
  for (let i = 0; i < 3; i++) {
    const fl = new THREE.Mesh(
      new THREE.ConeGeometry(0.36 - i * 0.08, 1.15 - i * 0.18, 7),
      new THREE.MeshBasicMaterial({ color: fCols[i] })
    );
    fl.position.set(-3.4 + (i - 1) * 0.18, 0.72, -5.05 + i * 0.06);
    grp.add(fl);
    flames.push(fl);
  }
  const hearthLight = new THREE.PointLight('#ff9844', 5.2, 20, 1.5);
  hearthLight.position.set(-3.4, 1.6, -4.0);
  grp.add(hearthLight);

  // Warm Wooden Cot & Quilt Blanket at (x = 2.6, z = -3.4) where Gary wakes up!
  const cotGrp = new THREE.Group();
  cotGrp.position.set(2.6, 0, -3.4);
  const cotFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 2.1), beamMat);
  cotFrame.position.y = 0.45; cotFrame.castShadow = true; cotFrame.receiveShadow = true; cotGrp.add(cotFrame);
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.32, 1.95),
    new THREE.MeshStandardMaterial({ color: '#e8dfce', roughness: 0.88 })
  );
  mattress.position.y = 0.86; mattress.receiveShadow = true; cotGrp.add(mattress);
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.36, 2.02),
    new THREE.MeshStandardMaterial({ map: loadPBR('fabric.jpg', 2, 2), color: '#3b6478', roughness: 0.85 })
  );
  blanket.position.set(-0.48, 0.88, 0); cotGrp.add(blanket);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 1.45), new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.9 }));
  pillow.position.set(1.12, 1.10, 0); cotGrp.add(pillow);
  grp.add(cotGrp);

  // Exposed High Overhead Oak Timber Beam at y = 4.35, z = -3.6 (SOLO Ninja_Cat 1-by-1 Perch!)
  const overheadBeam = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.48, 0.56), beamMat);
  overheadBeam.position.set(0, 4.35, -3.6); overheadBeam.castShadow = true; grp.add(overheadBeam);

  // Open Arched Cabin Timber Doorway on Left Wall at x = -8.9, z = 1.6 (SOLO Knight_Cat 1-by-1 Guard Post!)
  const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.6, 0.45), beamMat);
  doorFrameL.position.set(-9.05, 2.3, 0.05); grp.add(doorFrameL);
  const doorFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.6, 0.45), beamMat);
  doorFrameR.position.set(-9.05, 2.3, 3.15); grp.add(doorFrameR);
  const doorTop = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.55, 3.6), beamMat);
  doorTop.position.set(-9.05, 4.7, 1.6); grp.add(doorTop);
  const doorSky = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 4.3),
    new THREE.MeshBasicMaterial({ map: bakeCabinWindowTex() })
  );
  doorSky.rotation.y = Math.PI / 2;
  doorSky.position.set(-9.04, 2.2, 1.6);
  grp.add(doorSky);

  // Hanging Brass Lantern at (x = 0.0, y = 5.4, z = 0.2)
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), new THREE.MeshStandardMaterial({ color: '#2b2420' }));
  chain.position.set(0, 6.6, 0.2); grp.add(chain);
  const lantGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: '#ffe694' }));
  lantGlow.position.set(0, 5.4, 0.2); grp.add(lantGlow);
  const cabinFill = new THREE.PointLight('#ffdb9e', 3.4, 24, 1.4);
  cabinFill.position.set(0.5, 4.8, 1.2);
  grp.add(cabinFill);

  return {
    group: grp,
    cotWorld: [90 + 2.6, 1.02, -3.4],
    beamPerchWorld: [90 - 0.6, 4.59, -3.6],
    doorGuardWorld: [90 - 7.3, 0.0, 1.6],
    rugCenterWorld: [90 + 0.0, 0.04, 0.6],
    updateCabin(t) {
      flames.forEach((fl, i) => {
        fl.scale.set(0.9 + Math.sin(t * 14 + i * 2) * 0.14, 0.85 + Math.cos(t * 18 + i) * 0.22, 0.9 + Math.sin(t * 12 + i) * 0.14);
      });
      hearthLight.intensity = 4.8 + Math.sin(t * 15) * 0.65 + Math.cos(t * 23) * 0.35;
    },
  };
}

// =============================================================================
// 5. WORLD 3 (x=180): SUNLIT AWAKENING CANYON (1-BY-1 ELEMENTAL CAT ARENA!)
// =============================================================================

export function buildAwakeningCanyonSet(loadPBR, nature) {
  const grp = new THREE.Group();
  grp.position.set(180, 0, 0);

  // Sunlit Wide Canyon Meadow Floor (generous open arena!)
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({
      map: loadPBR('grass.jpg', 24, 24), normalMap: loadPBR('grass_n.jpg', 24, 24),
      color: '#5a944a', roughness: 0.88,
    })
  );
  meadow.rotation.x = -Math.PI / 2; meadow.receiveShadow = true; grp.add(meadow);

  // Sunlit Sandy Training Clearing Ring
  const clearing = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 9.2, 0.06, 28),
    new THREE.MeshStandardMaterial({
      map: loadPBR('sand.jpg', 5, 5), normalMap: loadPBR('sand_n.jpg', 5, 5),
      color: '#b89e78', roughness: 0.92,
    })
  );
  clearing.position.set(0, 0.02, -0.5); clearing.receiveShadow = true; grp.add(clearing);

  // Canyon Sandstone / Granite Rim Cliffs Surrounding the Valley
  const cliffMat = new THREE.MeshStandardMaterial({
    map: loadPBR('stone.jpg', 6, 4), normalMap: loadPBR('stone_n.jpg', 6, 4),
    color: '#88725e', roughness: 0.84,
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = 28 + hash01(i * 11) * 10;
    const h = 14 + hash01(i * 19) * 14;
    const c = new THREE.Mesh(new THREE.BoxGeometry(14 + hash01(i * 7) * 8, h, 8), cliffMat);
    c.position.set(Math.cos(a) * rad, h / 2 - 0.5, Math.sin(a) * rad);
    c.rotation.y = -a + Math.PI / 2;
    grp.add(c);
  }

  // 36 Fast Fog-Lit Poly Haven Pines Ringing the Canyon (clear open center!)
  const fKinds = ['fir_a', 'fir_b', 'fir_c', 'island_tree_01'];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rad = 14.5 + hash01(i * 13) * 14.0;
    const tx = Math.cos(a) * rad;
    const tz = Math.sin(a) * rad;
    grp.add(makePhotoTree(nature, fKinds[i % 4], tx, tz, 12 + hash01(i * 5) * 9, '#d6f0cc', hash01(i * 23) * 6.28, 0));
  }

  // Twin Ancient Carved Stone Cat-Summoner Monolith Pillars (for Aurora_Spirit_Cat's glide!)
  const runeTex = bakeMonolithRuneTex();
  const monoMat = new THREE.MeshStandardMaterial({ map: runeTex, roughness: 0.65, emissive: '#1e6e7c', emissiveIntensity: 0.25 });
  for (const mx of [-4.6, 4.6]) {
    const mono = new THREE.Mesh(new THREE.BoxGeometry(1.45, 5.2, 1.45), monoMat);
    mono.position.set(mx, 2.6, -2.6); mono.castShadow = true; mono.receiveShadow = true; grp.add(mono);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.2, 4), monoMat);
    cap.position.set(mx, 5.8, -2.6); cap.rotation.y = Math.PI / 4; grp.add(cap);
  }

  // SHATTERABLE 3D PINE TARGET STUMP at local (0, 0, -2.8) + 8 Real-Physics Flying Splinter Chunks!
  const barkMat = new THREE.MeshStandardMaterial({ map: loadPBR('wood.jpg', 2, 1), color: '#6b4226', roughness: 0.86 });
  const heartMat = new THREE.MeshStandardMaterial({ color: '#d8b482', roughness: 0.78 });
  const stumpWhole = new THREE.Group();
  stumpWhole.position.set(0, 0, -2.8);
  const stBody = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 1.65, 10), [barkMat, heartMat, barkMat]);
  stBody.position.y = 0.825; stBody.castShadow = true; stBody.receiveShadow = true; stumpWhole.add(stBody);
  grp.add(stumpWhole);

  const splinters = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.28 + hash01(i * 7) * 0.25, 0.75 + hash01(i * 11) * 0.45, 0.22), i % 2 === 0 ? barkMat : heartMat);
    sp.visible = false; sp.castShadow = true;
    const ang = (i / 8) * Math.PI * 2 + 0.25;
    sp.userData = {
      v0: [Math.cos(ang) * (4.8 + hash01(i * 13) * 3.8), 6.5 + hash01(i * 17) * 4.2, Math.sin(ang) * (4.8 + hash01(i * 19) * 3.8) - 1.5],
      omega: [(hash01(i * 5) - 0.5) * 16, (hash01(i * 9) - 0.5) * 14, (hash01(i * 3) - 0.5) * 16],
    };
    grp.add(sp);
    splinters.push(sp);
  }

  // 14 Erupting Translucent Glacial Frost Spikes Ring (for towering Frost_Guardian_Cat reveal!)
  const frostRing = new THREE.Group();
  frostRing.position.set(0, 0, 0.8);
  const iceMat = new THREE.MeshStandardMaterial({
    color: '#88e8ff', roughness: 0.14, metalness: 0.22,
    emissive: '#22a6e8', emissiveIntensity: 0.45, transparent: true, opacity: 0.88,
  });
  const frostSpikes = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r = 2.6 + (i % 2) * 0.85;
    const h = 1.4 + hash01(i * 13) * 1.8;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.32, h, 5), iceMat);
    sp.position.set(Math.cos(a) * r, h * 0.42, Math.sin(a) * r);
    sp.rotation.z = -Math.cos(a) * 0.28;
    sp.rotation.x = Math.sin(a) * 0.28;
    frostRing.add(sp);
    frostSpikes.push(sp);
  }
  frostRing.visible = false;
  grp.add(frostRing);

  // Warm Golden Sunbeams Piercing the Canyon Sky!
  const rayMat = new THREE.MeshBasicMaterial({ color: '#fff3ba', transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const ray = new THREE.Mesh(new THREE.ConeGeometry(3.2, 24, 10, 1, true), rayMat);
    ray.position.set(-8 + i * 4.0, 11, -6 + (i % 2) * 6); ray.rotation.z = deg(-16); grp.add(ray);
  }

  return {
    group: grp,
    stumpWorld: [180.0, 0.85, -2.8],
    updateCanyon(t, shatterTime = 999, frostAlpha = 0) {
      const dtS = t - shatterTime;
      if (dtS < 0) {
        stumpWhole.visible = true;
        for (const sp of splinters) sp.visible = false;
      } else {
        stumpWhole.visible = false;
        for (const sp of splinters) {
          sp.visible = true;
          const st = evalBallisticBounce({
            p0: [0, 0.9, -2.8], v0: sp.userData.v0, dt: dtS, g: 24.0, floorY: 0.18,
            restitution: 0.36, friction: 0.58, omega: sp.userData.omega,
          });
          sp.position.set(st.pos[0], st.pos[1], st.pos[2]);
          sp.rotation.set(st.rot[0], st.rot[1], st.rot[2]);
        }
      }
      if (frostAlpha > 0.01) {
        frostRing.visible = true;
        frostRing.scale.set(1, clamp(frostAlpha), 1);
      } else {
        frostRing.visible = false;
      }
    },
  };
}

// =============================================================================
// 6. WORLD 4 (x=270): CORONATION NIGHT — LANTERN-LIT ROYAL PLAZA & ARCHWAY!
// =============================================================================

export function buildCoronationNightSet(loadPBR, nature) {
  const grp = new THREE.Group();
  grp.position.set(270, 0, 0);

  // Starlit Deep Sapphire Night Sky Dome surrounding Coronation Town!
  const nightDome = new THREE.Mesh(
    new THREE.SphereGeometry(96, 28, 18),
    new THREE.MeshBasicMaterial({ map: bakeNightSkyDomeTex(), side: THREE.BackSide, fog: false })
  );
  nightDome.position.set(0, 6, 4);
  grp.add(nightDome);

  const cobbleMat = new THREE.MeshStandardMaterial({
    map: loadPBR('cobble.jpg', 14, 18), normalMap: loadPBR('cobble_n.jpg', 14, 18),
    color: '#8894aa', roughness: 0.58,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: loadPBR('stone.jpg', 4, 3), normalMap: loadPBR('stone_n.jpg', 4, 3),
    color: '#8e98ae', roughness: 0.66,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f8c83c', roughness: 0.22, metalness: 0.86 });
  const velvetMat = new THREE.MeshStandardMaterial({ map: loadPBR('fabric.jpg', 2, 6), color: '#a21830', roughness: 0.80 });

  // Grand Cobblestone Coronation Plaza & Boulevard (z = -16..+36)
  const plazaFloor = new THREE.Mesh(new THREE.BoxGeometry(64, 0.2, 66), cobbleMat);
  plazaFloor.position.set(0, -0.1, 10); plazaFloor.receiveShadow = true; grp.add(plazaFloor);

  // Royal Crimson & Gold Runner Carpet stretching cleanly from Archway (z=12) straight to Stage (z=-8)!
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 22.0), velvetMat);
  carpet.position.set(0, 0.03, 2.0); carpet.receiveShadow = true; grp.add(carpet);
  for (const sx of [-2.18, 2.18]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 22.0), goldMat);
    trim.position.set(sx, 0.035, 2.0); grp.add(trim);
  }

  // Grand Elevated Coronation Stage & Castle Facade Backdrop (z = -8..-15)
  const stage = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.75, 6.8), stoneMat);
  stage.position.set(0, 0.375, -8.8); stage.receiveShadow = true; grp.add(stage);
  const stepFront = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.36, 1.4), stoneMat);
  stepFront.position.set(0, 0.18, -4.8); stepFront.receiveShadow = true; grp.add(stepFront);
  const stageVelvet = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.05, 6.0), velvetMat);
  stageVelvet.position.set(0, 0.77, -8.8); grp.add(stageVelvet);

  // Royal Back Castle Towers & Banners
  const castleBack = new THREE.Mesh(new THREE.BoxGeometry(24, 13.5, 2.2), stoneMat);
  castleBack.position.set(0, 6.75, -13.6); grp.add(castleBack);
  for (const sx of [-9.5, 9.5]) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 17, 12), stoneMat);
    tw.position.set(sx, 8.5, -12.6); grp.add(tw);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(2.7, 6.5, 10), new THREE.MeshStandardMaterial({ color: '#22386e', roughness: 0.45 }));
    sp.position.set(sx, 20.0, -12.6); grp.add(sp);
  }
  for (const bx of [-4.6, 4.6]) {
    const banner = new THREE.Mesh(new THREE.BoxGeometry(1.7, 6.4, 0.12), velvetMat);
    banner.position.set(bx, 6.8, -12.35); grp.add(banner);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
    crest.position.set(bx, 7.2, -12.22); grp.add(crest);
  }

  // Velvet Crown Pillow Pedestal on Stage at local (1.8, 0.78, -7.8)
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, 1.15, 12), stoneMat);
  ped.position.set(1.8, 1.32, -7.8); ped.castShadow = true; grp.add(ped);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 0.82), velvetMat);
  pillow.position.set(1.8, 1.98, -7.8); grp.add(pillow);

  // Grand Stone Coronation Archway at z = 12.2 (where Tom & Gary arrive!)
  for (const sx of [-4.6, 4.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.9, 7.8, 2.1), stoneMat);
    col.position.set(sx, 3.9, 12.2); col.castShadow = true; grp.add(col);
    // Warm burning archway torches!
    const braz = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.25, 0.6, 8), new THREE.MeshStandardMaterial({ color: '#282c38', metalness: 0.7 }));
    braz.position.set(sx * 0.74, 4.2, 11.2); grp.add(braz);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 7), new THREE.MeshBasicMaterial({ color: '#ffb842' }));
    fl.position.set(sx * 0.74, 4.82, 11.2); grp.add(fl);
  }
  const archSpan = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.8, 2.2), stoneMat);
  archSpan.position.set(0, 8.0, 12.2); grp.add(archSpan);
  const archCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), goldMat);
  archCrest.position.set(0, 9.3, 12.2); grp.add(archCrest);

  // 12 Warm Candlelit HTML-Baked Medieval Cottages Flanking the Plaza (wide open corridor!)
  const nightFacades = [
    bakeNightFacadeTex('#b8b6c8', '#2a1c18', '#1e3a5c'),
    bakeNightFacadeTex('#c4b4aa', '#2c1814', '#5c202c'),
  ];
  const shingleMap = loadPBR('shingle.jpg', 3, 2);
  const housePositions = [
    [-11.8, 6], [11.8, 6], [-11.8, -1.5], [11.8, -1.5],
    [-11.8, 17], [11.8, 17], [-11.8, 24.5], [11.8, 24.5],
    [-19.0, 10], [19.0, 10], [-19.0, 20], [19.0, 20],
  ];
  housePositions.forEach(([hx, hz], idx) => {
    const h = new THREE.Group();
    h.position.set(hx, 0, hz);
    h.rotation.y = hx < 0 ? deg(90) : deg(-90);
    const b = new THREE.Mesh(new THREE.BoxGeometry(6.2, 6.0, 5.4), new THREE.MeshStandardMaterial({ map: nightFacades[idx % 2], roughness: 0.78 }));
    b.position.y = 3.0; h.add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.4, 4), new THREE.MeshStandardMaterial({ map: shingleMap, color: idx % 2 === 0 ? '#2b3e62' : '#5e2c34', roughness: 0.78 }));
    r.rotation.y = Math.PI / 4; r.position.y = 7.6; h.add(r);
    grp.add(h);
  });

  // 42 Gently Drifting Warm Golden Floating Coronation Sky Lanterns (luminous glow over the plaza!)
  const lanterns = [];
  const lantGeo = new THREE.BoxGeometry(0.62, 0.84, 0.62);
  const lantMat = new THREE.MeshBasicMaterial({ color: '#ffcb48' });
  const lantCoreMat = new THREE.MeshBasicMaterial({ color: '#fff8d4', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });
  const lantHaloGeo = new THREE.SphereGeometry(0.75, 8, 6);
  for (let i = 0; i < 42; i++) {
    const lg = new THREE.Group();
    const box = new THREE.Mesh(lantGeo, lantMat);
    const halo = new THREE.Mesh(lantHaloGeo, lantCoreMat);
    lg.add(box, halo);
    lg.userData = {
      x: (hash01(i * 13 + 1) - 0.5) * 28,
      y0: 3.4 + hash01(i * 17 + 3) * 14,
      z: -10 + hash01(i * 23 + 7) * 32,
      ph: hash01(i * 29) * 6.28,
      spd: 0.30 + hash01(i * 7) * 0.34,
    };
    grp.add(lg);
    lanterns.push(lg);
  }

  // Warm Stage & Archway Coronation Point Lights!
  const stageLight = new THREE.PointLight('#ffd27a', 6.0, 26, 1.3);
  stageLight.position.set(0, 5.6, -6.2); grp.add(stageLight);
  const archLight = new THREE.PointLight('#ffca72', 5.2, 24, 1.3);
  archLight.position.set(0, 5.2, 10.2); grp.add(archLight);

  return {
    group: grp,
    stageY: 0.80,
    crownPillowWorld: [270 + 1.8, 2.26, -7.8],
    updateCoronation(t) {
      for (const l of lanterns) {
        const d = l.userData;
        const yOff = ((t * d.spd + d.ph) % 14);
        l.position.set(d.x + Math.sin(t * 0.7 + d.ph) * 0.65, d.y0 + yOff * 0.65, d.z + Math.cos(t * 0.5 + d.ph) * 0.45);
        l.rotation.y = t * 0.4 + d.ph;
      }
      stageLight.intensity = 5.6 + Math.sin(t * 6.5) * 0.45;
    },
  };
}
