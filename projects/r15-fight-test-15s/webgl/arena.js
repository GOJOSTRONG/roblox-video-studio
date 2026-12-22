// ============================================================================
// Procedural PBR Stone Dueling Arena (Sunlit Dusk Courtyard + Elevated Drop Plinth)
// Exact ground surface at world Y = 0.0000 for crisp sole-to-floor visibility!
// ============================================================================
import * as THREE from 'three';

function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFlagstonePBR() {
  const colorTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#363b46';
    ctx.fillRect(0, 0, w, h);
    const cols = 4, rows = 4;
    const cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) {
      const offX = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const seed = Math.abs(Math.sin((r * 17 + c * 31) * 12.9898) * 43758.5453) % 1;
        const shade = Math.round(74 + seed * 32);
        const warm = Math.round(seed * 10);
        ctx.fillStyle = `rgb(${shade + warm},${shade + 4},${shade + 12})`;
        const x = c * cw + offX + 4;
        const y = r * ch + 4;
        ctx.fillRect(x, y, cw - 8, ch - 8);
        // Subtle bevel highlight on stone edge
        ctx.strokeStyle = 'rgba(215, 224, 240, 0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, cw - 12, ch - 12);
      }
    }
    // Fine weathered grit speckles (deterministic LCG)
    let s = 1337;
    for (let i = 0; i < 2400; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const px = s % w;
      s = (s * 1664525 + 1013904223) >>> 0;
      const py = s % h;
      const dark = (s & 1) === 0;
      ctx.fillStyle = dark ? 'rgba(18,22,30,0.16)' : 'rgba(220,226,238,0.12)';
      ctx.fillRect(px, py, 2, 2);
    }
  }, 10, 10, true);

  const roughTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(0, 0, w, h);
    const cols = 4, rows = 4;
    const cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) {
      const offX = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = '#8e8e8e';
        ctx.fillRect(c * cw + offX + 3, r * ch + 3, cw - 6, ch - 6);
      }
    }
  }, 10, 10, false);

  return new THREE.MeshStandardMaterial({
    map: colorTex,
    roughnessMap: roughTex,
    roughness: 0.78,
    metalness: 0.08,
  });
}

function makeSkyDome() {
  const skyTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.00, '#0f1b33');
    g.addColorStop(0.32, '#223a63');
    g.addColorStop(0.56, '#6e6582');
    g.addColorStop(0.72, '#db8b58');
    g.addColorStop(0.84, '#f2bd7c');
    g.addColorStop(1.00, '#3a3442');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Warm setting sun disc in back horizon
    const rad = ctx.createRadialGradient(w * 0.72, h * 0.66, 8, w * 0.72, h * 0.66, 130);
    rad.addColorStop(0, 'rgba(255,244,210,0.95)');
    rad.addColorStop(0.28, 'rgba(255,196,120,0.45)');
    rad.addColorStop(1, 'rgba(255,150,80,0.0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);
  }, 1, 1, true);
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(140, 28, 18),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
  );
  mesh.name = 'SkyDome';
  return mesh;
}

export function buildArena(scene) {
  const group = new THREE.Group();
  group.name = 'ArenaRoot';

  group.add(makeSkyDome());

  // Main dueling floor slab: top face sits at EXACT Y = 0.0000!
  const stoneMat = makeFlagstonePBR();
  const floorGeo = new THREE.BoxGeometry(56, 1.0, 56);
  const floor = new THREE.Mesh(floorGeo, stoneMat);
  floor.name = 'ArenaFloor';
  floor.position.set(0, -0.5, 0); // top surface = -0.5 + 0.5 = 0.0000 exact!
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle inlaid brass dueling ring flush on stone (y = 0.004) for clear spatial reference!
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc9a45c, roughness: 0.36, metalness: 0.78,
  });
  const arenaRing = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.95, 64), ringMat);
  arenaRing.name = 'ArenaRing';
  arenaRing.rotation.x = -Math.PI * 0.5;
  arenaRing.position.set(0.6, 0.004, 0.0);
  arenaRing.receiveShadow = true;
  group.add(arenaRing);

  // Subtle foot-placement grid lines inside ring so zero foot-sliding & grounded IK are visually obvious!
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(2.55, 2.72, 48), ringMat);
  innerRing.rotation.x = -Math.PI * 0.5;
  innerRing.position.set(0.6, 0.004, 0.0);
  innerRing.receiveShadow = true;
  group.add(innerRing);

  // Elevated Launch Stone Pillar for Azure's Opening Drop (top face at EXACT Y = 7.700!)
  // Positioned cleanly at X = -4.80, Z = 0.0 so Azure drops cleanly onto X = -2.20!
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x4f5666, roughness: 0.82, metalness: 0.06,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x677082, roughness: 0.70, metalness: 0.12,
  });
  const plinth = new THREE.Group();
  plinth.name = 'LaunchPlinth';
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.5, 7.35, 2.5), pillarMat);
  shaft.position.set(-4.80, 7.35 * 0.5, 0.0);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  plinth.add(shaft);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.35, 2.9), capMat);
  cap.position.set(-4.80, 7.35 + 0.175, 0.0); // Top = exact 7.700!
  cap.castShadow = true;
  cap.receiveShadow = true;
  plinth.add(cap);
  group.add(plinth);

  // Perimeter temple columns (kept well outside r >= 12.5 so drone camera NEVER hits them!)
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x8e3232, roughness: 0.62, metalness: 0.12 });
  const torchMat = new THREE.MeshStandardMaterial({
    color: 0xffb858, emissive: 0xff7b22, emissiveIntensity: 2.2, roughness: 0.2,
  });
  const colCount = 8;
  for (let i = 0; i < colCount; i++) {
    const ang = (i / colCount) * Math.PI * 2 + Math.PI / 8;
    const r = 16.5;
    const cx = Math.cos(ang) * r;
    const cz = Math.sin(ang) * r;
    const colG = new THREE.Group();
    colG.name = `PerimeterColumn_${i}`;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 2.2), capMat);
    base.position.set(cx, 0.45, cz);
    base.castShadow = true;
    base.receiveShadow = true;
    colG.add(base);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 10.5, 12), trimMat);
    body.position.set(cx, 0.9 + 5.25, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    colG.add(body);
    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.36, 0.55, 10), ringMat);
    brazier.position.set(cx, 11.65, cz);
    colG.add(brazier);
    const ember = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), torchMat);
    ember.position.set(cx, 12.05, cz);
    colG.add(ember);
    group.add(colG);
  }

  // Distant mountain ridge silhouettes for parallax depth during drone orbits & dives
  const mtnMat = new THREE.MeshStandardMaterial({
    color: 0x262e42, roughness: 0.95, metalness: 0.02,
  });
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const dist = 58 + (i % 3) * 14;
    const h = 22 + ((i * 19) % 24);
    const rad = 14 + ((i * 7) % 10);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 5), mtnMat);
    cone.position.set(Math.cos(ang) * dist, h * 0.42 - 2, Math.sin(ang) * dist);
    cone.rotation.y = i * 0.7;
    group.add(cone);
  }

  // Deterministic basalt impact debris pool (18 rock chunks controlled purely by t!)
  const debrisGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const debrisMat = new THREE.MeshStandardMaterial({
    color: 0x5c6270, roughness: 0.86, metalness: 0.08,
  });
  const debrisChunks = [];
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(debrisGeo, debrisMat);
    m.name = `DebrisChunk_${i}`;
    m.visible = false;
    m.castShadow = true;
    const s = 0.55 + ((i * 37) % 10) * 0.11;
    m.scale.set(s * 1.15, s * 0.72, s);
    group.add(m);
    debrisChunks.push({
      mesh: m,
      radiusY: 0.24 * s * 0.72,
      angle: (i / 18) * Math.PI * 2 + (i % 3) * 0.21,
      speedH: 3.4 + ((i * 23) % 11) * 0.48,
      v0y: 6.2 + ((i * 17) % 9) * 0.95,
      spinX: 5.5 + (i % 5) * 2.1,
      spinZ: -4.2 - (i % 4) * 1.9,
    });
  }

  // Deterministic spark streaks pool (24 sharp metallic spark needles!)
  const sparkGeo = new THREE.BoxGeometry(0.055, 0.055, 0.75);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xfff0a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const sparks = [];
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    m.name = `ImpactSpark_${i}`;
    m.visible = false;
    group.add(m);
    const phi = (i / 24) * Math.PI * 2 + (i % 3) * 0.17;
    const elev = -0.35 + ((i * 29) % 11) * 0.13;
    const dir = new THREE.Vector3(
      Math.cos(phi) * Math.cos(elev),
      Math.sin(elev) + 0.25,
      Math.sin(phi) * Math.cos(elev),
    ).normalize();
    sparks.push({
      mesh: m,
      dir,
      speed: 7.5 + ((i * 19) % 10) * 1.2,
    });
  }

  scene.add(group);
  return { group, debrisChunks, sparks, launchPlinth: plinth };
}

/**
 * Pure stateless ballistic updater for flying basalt debris with bounce & ZERO floor clipping!
 */
export function updateDebrisBurst(debrisChunks, t, burstSpec) {
  const g = 34.0;
  for (let i = 0; i < debrisChunks.length; i++) {
    const d = debrisChunks[i];
    if (!burstSpec || t < burstSpec.t0 || t > burstSpec.t0 + 1.55) {
      d.mesh.visible = false;
      continue;
    }
    const dt = t - burstSpec.t0;
    const scale = burstSpec.scale || 1.0;
    const v0y = d.v0y * scale;
    const vH = d.speedH * scale;
    const floorMin = d.radiusY; // keeps bottom of rock >= 0.0000!

    const t1 = (2.0 * v0y) / g;
    let y = floorMin;
    let distH = vH * dt;
    if (dt < t1) {
      y = Math.max(floorMin, floorMin + v0y * dt - 0.5 * g * dt * dt);
    } else {
      // Small deterministic stone bounce!
      const v1 = v0y * 0.34;
      const dt2 = dt - t1;
      const t2 = (2.0 * v1) / g;
      if (dt2 < t2) {
        y = Math.max(floorMin, floorMin + v1 * dt2 - 0.5 * g * dt2 * dt2);
        distH = vH * t1 + vH * 0.52 * dt2;
      } else {
        y = floorMin;
        const dt3 = Math.min(0.28, dt2 - t2);
        distH = vH * t1 + vH * 0.52 * t2 + vH * 0.14 * dt3;
      }
    }

    const fade = dt > 1.15 ? Math.max(0.01, 1.0 - (dt - 1.15) / 0.40) : 1.0;
    d.mesh.visible = fade > 0.03;
    d.mesh.position.set(
      burstSpec.origin[0] + Math.cos(d.angle) * distH,
      y,
      burstSpec.origin[2] + Math.sin(d.angle) * distH,
    );
    d.mesh.rotation.set(d.spinX * dt, d.angle, d.spinZ * dt);
  }
}

/**
 * Pure stateless updater for crisp steel-on-steel impact sparks.
 */
export function updateSparkBurst(sparks, t, burstSpec) {
  for (let i = 0; i < sparks.length; i++) {
    const s = sparks[i];
    if (!burstSpec || t < burstSpec.t0 || t > burstSpec.t0 + 0.34) {
      s.mesh.visible = false;
      continue;
    }
    const dt = t - burstSpec.t0;
    const u = dt / 0.34;
    const dist = s.speed * dt * (1.0 - 0.42 * u);
    const x = burstSpec.origin[0] + s.dir.x * dist;
    const y = Math.max(0.08, burstSpec.origin[1] + s.dir.y * dist - 4.8 * dt * dt);
    const z = burstSpec.origin[2] + s.dir.z * dist;
    s.mesh.visible = true;
    s.mesh.position.set(x, y, z);
    s.mesh.lookAt(x + s.dir.x, y + s.dir.y - 9.6 * dt * 0.15, z + s.dir.z);
    const sc = Math.max(0.05, (1.0 - u) * (burstSpec.scale || 1.0));
    s.mesh.scale.set(sc, sc, sc * 1.4);
  }
}
