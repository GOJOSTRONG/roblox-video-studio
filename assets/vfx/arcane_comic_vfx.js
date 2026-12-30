// ============================================================================
// CahBoo-Grade Arcane Magic & 2D Comic Overlay VFX Engine (`v13`)
// ============================================================================
// Pure deterministic stateless f(t) effects built for Three.js r175 + SwiftShader:
//   1. `createArcaneRuneCircle()` : Crisp 1024x1024 geometric gold+cyan magic
//      circle stack (counter-rotating outer rune ring + inner star polygon)
//      usable as floor circles, orbiting spell rings, or giant magic barriers!
//   2. `createManaSparkleField()` : Crisp 4-point glowing star sprites
//   3. `createEnergyBirds()`      : Fluttering glowing cyan/gold mana birds
//   4. `createBillowingSmokeCloud()` : Soft radial-alpha smoke puffs
//   5. `createShatterBurst()`     : Tumbling glowing wood/mana shatter splinters
//   6. `createInstancedR6Crowd()` : 1-draw-call InstancedMesh R6 spectators
//   7. `drawComicOverlay2D()`     : Floating cartoon thought bubbles w/ custom
//      vector mini-illustrations, anime radial speed-lines, & impact starbursts!
// ============================================================================

import * as THREE from 'three';

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const frac = (x) => x - Math.floor(x);
const hash1 = (n) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453123);

// ============================================================================
// 1. PROCEDURAL 1024x1024 CRISP GEOMETRIC ARCANE RUNE CIRCLE TEXTURE & STACK
// ============================================================================

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

function makeArcaneRuneTexture(primaryHex = '#ffdc64', secondaryHex = '#66e8ff', variant = 'outer') {
  const S = 1024;
  const cx = S / 2;
  const cy = S / 2;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, S, S);

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle luminous aura halo (restrained so crisp glyph lines stay razor-sharp!)
  const radG = ctx.createRadialGradient(0, 0, 80, 0, 0, 480);
  radG.addColorStop(0, 'rgba(110, 232, 255, 0.24)');
  radG.addColorStop(0.55, 'rgba(255, 212, 92, 0.14)');
  radG.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = radG;
  ctx.beginPath();
  ctx.arc(0, 0, 480, 0, Math.PI * 2);
  ctx.fill();

  const strokeGlow = (col, width) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
  };

  if (variant === 'outer') {
    // Double outer perimeter rings
    strokeGlow(primaryHex, 10);
    ctx.beginPath(); ctx.arc(0, 0, 468, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 396, 0, Math.PI * 2); ctx.stroke();

    // 24 crisp golden arcane rune symbols orbiting between the outer rings
    ctx.fillStyle = primaryHex;
    ctx.shadowColor = primaryHex;
    ctx.shadowBlur = 10;
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -432);
      ctx.fillText(RUNES[i % RUNES.length], 0, 0);
      ctx.restore();
    }

    // 8 compass spikes & diamond nodes
    strokeGlow(secondaryHex, 7);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -496);
      ctx.lineTo(18, -468);
      ctx.lineTo(0, -448);
      ctx.lineTo(-18, -468);
      ctx.closePath();
      ctx.fillStyle = secondaryHex;
      ctx.fill();
      ctx.restore();
    }

    // Interlocking twin squares (8-point arcane octagram!)
    strokeGlow(primaryHex, 8);
    for (let rot of [0, Math.PI / 4]) {
      ctx.save();
      ctx.rotate(rot);
      ctx.strokeRect(-278, -278, 556, 556);
      ctx.restore();
    }
  } else {
    // Inner cyan counter-rotating hexagram + sacred circles!
    strokeGlow(secondaryHex, 9);
    ctx.beginPath(); ctx.arc(0, 0, 344, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 212, 0, Math.PI * 2); ctx.stroke();

    // Two opposing equilateral triangles (star hexagram)
    for (const rot of [0, Math.PI]) {
      ctx.save();
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * 336;
        const py = Math.sin(a) * 336;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // 6 miniature satellite rune rings at hexagram tips
    strokeGlow(primaryHex, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sx = Math.cos(a) * 276;
      const sy = Math.sin(a) * 276;
      ctx.beginPath(); ctx.arc(sx, sy, 42, 0, Math.PI * 2); ctx.stroke();
    }

    // Crisp central 4-point arcane core star
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = secondaryHex;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 112 : 34;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Multi-layer counter-rotating crisp 3D arcane rune circle (horizontal floor OR vertical shield!).
 */
export function createArcaneRuneCircle(opts = {}) {
  const radius = opts.radius ?? 2.4;
  const primary = opts.primary ?? '#ffdc64';
  const secondary = opts.secondary ?? '#66e8ff';
  const vertical = Boolean(opts.vertical);

  const texOuter = makeArcaneRuneTexture(primary, secondary, 'outer');
  const texInner = makeArcaneRuneTexture(primary, secondary, 'inner');

  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const matOuter = new THREE.MeshBasicMaterial({
    map: texOuter,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const matInner = new THREE.MeshBasicMaterial({
    map: texInner,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const group = new THREE.Group();
  const outerMesh = new THREE.Mesh(geo, matOuter);
  const innerMesh = new THREE.Mesh(geo, matInner);
  if (!vertical) {
    outerMesh.rotation.x = -Math.PI / 2;
    innerMesh.rotation.x = -Math.PI / 2;
    innerMesh.position.y = 0.04;
  } else {
    innerMesh.position.z = 0.06;
  }
  group.add(outerMesh, innerMesh);

  return {
    group,
    update(t, opacity = 1.0, scaleMult = 1.0, speed = 1.0) {
      const vis = opacity > 0.01 && scaleMult > 0.01;
      group.visible = vis;
      if (!vis) return;
      group.scale.setScalar(scaleMult);
      if (!vertical) {
        outerMesh.rotation.z = t * 0.55 * speed;
        innerMesh.rotation.z = -t * 0.92 * speed;
      } else {
        outerMesh.rotation.z = t * 0.65 * speed;
        innerMesh.rotation.z = -t * 1.15 * speed;
      }
      const pulse = 0.92 + 0.08 * Math.sin(t * 7.5);
      matOuter.opacity = clamp(opacity * pulse, 0, 1);
      matInner.opacity = clamp(opacity * 0.94 * pulse, 0, 1);
    },
    dispose() {
      geo.dispose();
      matOuter.dispose();
      matInner.dispose();
      texOuter.dispose();
      texInner.dispose();
    },
  };
}

/**
 * Colossal 5-Layer 3D Nested Conical Arcane Barrier Tunnel (CahBoo Climax Standard!):
 * 5 counter-rotating gold/cyan rune circles stacked cleanly along local +Z depth with
 * receding radii + a glowing concentric aura shell so side & 3/4 wide shots show true
 * monumental 3D magic depth instead of a single flat 2D disc!
 */
export function createNestedArcaneBarrier(opts = {}) {
  const maxRadius = opts.radius ?? 3.25;
  const primary = opts.primary ?? '#ffde66';
  const secondary = opts.secondary ?? '#5cecff';

  const texOuter = makeArcaneRuneTexture(primary, secondary, 'outer');
  const texInner = makeArcaneRuneTexture(primary, secondary, 'inner');
  const group = new THREE.Group();

  // 5 staggered 3D depth rings forming a glowing arcane dome/tunnel facing +Z!
  const specs = [
    { z: -0.95, r: maxRadius * 0.56, tex: texInner, spd:  1.45, op: 0.85 },
    { z: -0.45, r: maxRadius * 0.78, tex: texOuter, spd: -1.10, op: 0.90 },
    { z:  0.00, r: maxRadius * 1.00, tex: texOuter, spd:  0.75, op: 0.98 },
    { z:  0.42, r: maxRadius * 0.82, tex: texInner, spd: -1.35, op: 0.92 },
    { z:  0.80, r: maxRadius * 0.48, tex: texInner, spd:  1.85, op: 0.96 },
  ];

  const layers = specs.map((sp) => {
    const geo = new THREE.PlaneGeometry(sp.r * 2, sp.r * 2);
    const mat = new THREE.MeshBasicMaterial({
      map: sp.tex,
      transparent: true,
      opacity: sp.op,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = sp.z;
    group.add(mesh);
    return { mesh, geo, mat, spd: sp.spd, baseOp: sp.op };
  });

  // Subtle shallow energy dome rim connecting the 5 rings (kept tight so it never slices neighboring faces!)
  const domeGeo = new THREE.SphereGeometry(maxRadius * 0.62, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.30);
  domeGeo.rotateX(Math.PI * 0.5);
  const domeMat = new THREE.MeshBasicMaterial({
    color: '#68eeff',
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.position.z = -0.55;
  group.add(domeMesh);

  return {
    group,
    update(t, opacity = 1.0, scaleMult = 1.0, speed = 1.0) {
      const vis = opacity > 0.01 && scaleMult > 0.01;
      group.visible = vis;
      if (!vis) return;
      group.scale.setScalar(scaleMult);
      const pulse = 0.90 + 0.10 * Math.sin(t * 8.5);
      for (const l of layers) {
        l.mesh.rotation.z = t * l.spd * speed;
        l.mat.opacity = clamp(opacity * l.baseOp * pulse, 0, 1);
      }
      domeMat.opacity = clamp(opacity * 0.16 * pulse, 0, 0.25);
    },
    dispose() {
      for (const l of layers) { l.geo.dispose(); l.mat.dispose(); }
      domeGeo.dispose(); domeMat.dispose();
      texOuter.dispose(); texInner.dispose();
    },
  };
}

/** Floor-hugging billowing dust skid trail left behind during dramatic knockback slides! */
export function createDustSkidTrail(count = 20) {
  const tex = makeSoftSmokeTexture();
  const geo = new THREE.PlaneGeometry(1.35, 1.35);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: '#dfd2be',
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const puffs = [];
  for (let i = 0; i < count; i++) {
    puffs.push({
      frac: i / Math.max(1, count - 1),
      lat: (hash1(i * 7.1) - 0.5) * 1.15,
      lift: 0.25 + hash1(i * 11.3) * 0.95,
      sc: 0.65 + hash1(i * 13.7) * 1.15,
      rot: hash1(i * 17.9) * Math.PI * 2,
    });
  }
  const dummy = new THREE.Object3D();

  return {
    mesh,
    update(age, startPos, endPos, camera, duration = 1.65) {
      if (age < 0 || age > duration) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const u = clamp(age / duration, 0, 1);
      mat.opacity = clamp((1 - u) * 0.80, 0, 0.80);
      for (let i = 0; i < count; i++) {
        const p = puffs[i];
        const travel = clamp(age / 0.42, 0, 1);
        if (p.frac > travel) {
          dummy.scale.setScalar(0.0001);
        } else {
          const localAge = clamp((age - p.frac * 0.35) / duration, 0, 1);
          const x = startPos.x + (endPos.x - startPos.x) * p.frac;
          const z = startPos.z + (endPos.z - startPos.z) * p.frac + p.lat;
          const y = 0.25 + p.lift * localAge;
          dummy.position.set(x, y, z);
          if (camera) dummy.quaternion.copy(camera.quaternion);
          dummy.rotateZ(p.rot + localAge * 1.2);
          dummy.scale.setScalar(p.sc * (0.45 + 1.05 * localAge));
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

// ============================================================================
// 2. CRISP 4-POINT MANA SPARKLE STARS & FLUTTERING ENERGY BIRDS
// ============================================================================

function makeStarSpriteTexture(coreHex = '#ffffff', glowHex = '#78ecff') {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.translate(64, 64);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
  g.addColorStop(0, coreHex);
  g.addColorStop(0.35, glowHex);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = coreHex;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 54 : 10;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createManaSparkleField(count = 42, opts = {}) {
  const tex = makeStarSpriteTexture('#ffffff', opts.color ?? '#7ceeff');
  const geo = new THREE.PlaneGeometry(0.34, 0.34);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const seeds = [];
  for (let i = 0; i < count; i++) {
    seeds.push({
      ang0: hash1(i * 3.1) * Math.PI * 2,
      rad: (opts.minR ?? 0.9) + hash1(i * 5.7) * ((opts.maxR ?? 3.6) - (opts.minR ?? 0.9)),
      y0: (opts.minY ?? 0.3) + hash1(i * 7.3) * ((opts.maxY ?? 4.6) - (opts.minY ?? 0.3)),
      spd: 0.45 + hash1(i * 11.1) * 1.15,
      sc: 0.45 + hash1(i * 13.9) * 1.05,
      ph: hash1(i * 17.3) * Math.PI * 2,
    });
  }

  const dummy = new THREE.Object3D();
  return {
    mesh,
    update(t, center, camera, intensity = 1.0) {
      mesh.visible = intensity > 0.02;
      if (!mesh.visible) return;
      mat.opacity = clamp(intensity * 0.95, 0, 1);
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        const a = s.ang0 + t * s.spd;
        const y = s.y0 + ((t * 0.65 + s.ph) % 2.4) * 0.55;
        dummy.position.set(
          center.x + Math.cos(a) * s.rad,
          center.y + y,
          center.z + Math.sin(a) * s.rad
        );
        if (camera) dummy.quaternion.copy(camera.quaternion);
        const tw = (0.35 + 0.65 * Math.abs(Math.sin(t * 5.5 + s.ph))) * s.sc * intensity;
        dummy.scale.setScalar(tw);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

/** Fluttering glowing golden/cyan arcane energy birds spiraling cleanly! */
export function createEnergyBirds(count = 6) {
  const group = new THREE.Group();
  const birds = [];
  const wingGeo = new THREE.ConeGeometry(0.18, 0.56, 3);
  wingGeo.rotateZ(Math.PI / 2);

  for (let i = 0; i < count; i++) {
    const col = i % 2 === 0 ? 0xffe27a : 0x72eeff;
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const b = new THREE.Group();
    const wL = new THREE.Mesh(wingGeo, mat);
    const wR = new THREE.Mesh(wingGeo, mat);
    wL.position.x = -0.18;
    wR.position.x = 0.18;
    wR.scale.x = -1;
    b.add(wL, wR);
    group.add(b);
    birds.push({ grp: b, wL, wR, mat, phase: i * 1.15, rad: 1.6 + (i % 3) * 0.75, yOff: 1.8 + (i % 3) * 0.95 });
  }

  return {
    group,
    update(t, center, intensity = 1.0) {
      group.visible = intensity > 0.02;
      if (!group.visible) return;
      for (let i = 0; i < birds.length; i++) {
        const b = birds[i];
        const a = t * 1.45 + b.phase;
        const r = b.rad * (0.85 + 0.18 * Math.sin(t * 2.1 + b.phase));
        const x = center.x + Math.cos(a) * r;
        const z = center.z + Math.sin(a) * r;
        const y = center.y + b.yOff + Math.sin(t * 3.2 + b.phase) * 0.38;
        b.grp.position.set(x, y, z);
        b.grp.rotation.y = -a;
        const flap = Math.sin(t * 16.0 + b.phase) * 0.68;
        b.wL.rotation.z = flap;
        b.wR.rotation.z = -flap;
        b.grp.scale.setScalar(0.85 * intensity);
        b.mat.opacity = clamp(intensity * 0.92, 0, 1);
      }
    },
    dispose() {
      wingGeo.dispose();
      for (const b of birds) b.mat.dispose();
    },
  };
}

// ============================================================================
// 3. BILLOWING SOFT SMOKE CLOUD & SHATTER SPLINTER BURST
// ============================================================================

function makeSoftSmokeTexture() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 118, 18, 128, 128, 118);
  g.addColorStop(0, 'rgba(255, 252, 245, 0.92)');
  g.addColorStop(0.55, 'rgba(222, 228, 242, 0.62)');
  g.addColorStop(1, 'rgba(180, 192, 215, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBillowingSmokeCloud(count = 22) {
  const tex = makeSoftSmokeTexture();
  const geo = new THREE.PlaneGeometry(1.5, 1.5);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const puffs = [];
  for (let i = 0; i < count; i++) {
    const a = hash1(i * 4.3) * Math.PI * 2;
    const sp = 0.8 + hash1(i * 8.1) * 2.4;
    puffs.push({
      vx: Math.cos(a) * sp,
      vy: 0.4 + hash1(i * 9.7) * 1.6,
      vz: Math.sin(a) * sp,
      sc: 0.75 + hash1(i * 12.3) * 1.35,
      rot0: hash1(i * 15.1) * Math.PI * 2,
    });
  }
  const dummy = new THREE.Object3D();

  return {
    mesh,
    update(age, origin, camera, duration = 1.1) {
      if (age < 0 || age > duration) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const u = clamp(age / duration, 0, 1);
      const ease = 1 - Math.pow(1 - u, 2.4);
      mat.opacity = clamp((1 - u) * 0.88, 0, 0.88);
      for (let i = 0; i < count; i++) {
        const p = puffs[i];
        dummy.position.set(
          origin.x + p.vx * ease,
          origin.y + p.vy * ease,
          origin.z + p.vz * ease
        );
        if (camera) dummy.quaternion.copy(camera.quaternion);
        dummy.rotateZ(p.rot0 + u * 1.4);
        dummy.scale.setScalar(p.sc * (0.45 + 1.15 * ease));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

export function createShatterBurst(count = 26, colorHex = 0x7ceeff) {
  const geo = new THREE.OctahedronGeometry(0.14, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const shards = [];
  for (let i = 0; i < count; i++) {
    const theta = hash1(i * 6.1) * Math.PI * 2;
    const phi = (hash1(i * 8.9) - 0.35) * Math.PI * 0.7;
    const spd = 2.6 + hash1(i * 11.7) * 5.2;
    shards.push({
      vx: Math.cos(theta) * Math.cos(phi) * spd,
      vy: 1.5 + Math.sin(phi) * spd,
      vz: Math.sin(theta) * Math.cos(phi) * spd,
      rx: 6 + hash1(i * 14.3) * 12,
      ry: 6 + hash1(i * 16.9) * 12,
      sc: 0.6 + hash1(i * 19.1) * 1.2,
    });
  }
  const dummy = new THREE.Object3D();

  return {
    mesh,
    update(age, origin, duration = 0.85) {
      if (age < 0 || age > duration) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const u = clamp(age / duration, 0, 1);
      mat.opacity = clamp((1 - u) * 1.1, 0, 1);
      for (let i = 0; i < count; i++) {
        const s = shards[i];
        dummy.position.set(
          origin.x + s.vx * age,
          origin.y + s.vy * age - 4.2 * age * age,
          origin.z + s.vz * age
        );
        dummy.rotation.set(s.rx * age, s.ry * age, age * 4);
        dummy.scale.set(s.sc * 0.5, s.sc * 1.5, s.sc * 0.5);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// ============================================================================
// 4. 2D COMIC OVERLAY ENGINE (THOUGHT BUBBLES, SPEED-LINES, IMPACT STARBURST!)
// ============================================================================

function drawMiniIllustration(ctx, kind, cx, cy, t) {
  ctx.save();
  ctx.translate(cx, cy);

  if (kind === 'broken_twig_fail') {
    // Hilarious cartoon snapped stick w/ tiny sad puff of smoke!
    const wobble = Math.sin(t * 14) * 0.08;
    ctx.rotate(wobble);
    ctx.strokeStyle = '#181422';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    // Left half of crooked brown twig
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.moveTo(-66, 22);
    ctx.lineTo(-10, -4);
    ctx.lineTo(-4, 10);
    ctx.lineTo(-60, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right snapped-off drooping half
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.lineTo(62, 24);
    ctx.lineTo(54, 38);
    ctx.lineTo(-2, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tiny comical red crack spark + gray "poof" puff
    ctx.fillStyle = '#d4dce8';
    ctx.beginPath();
    ctx.arc(0, -30, 18, 0, Math.PI * 2);
    ctx.arc(-18, -22, 13, 0, Math.PI * 2);
    ctx.arc(18, -22, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#708096';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Tiny dizzy cross spark at break
    ctx.strokeStyle = '#ff4b5c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-10, -16); ctx.lineTo(10, 4);
    ctx.moveTo(10, -16); ctx.lineTo(-10, 4);
    ctx.stroke();
  } else if (kind === 'eight_runes_shock') {
    // Glowing mini golden rune ring + cyan star icon!
    const spin = t * 2.2;
    ctx.rotate(spin);
    ctx.strokeStyle = '#f5a623';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#24c8ff';
    ctx.lineWidth = 5;
    ctx.strokeRect(-28, -28, 56, 56);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-28, -28, 56, 56);
  } else if (kind === 'goblet_knock_cat') {
    // Hilarious vector cartoon: orange cat paw cheekily tipping a golden royal goblet!
    const tip = 0.32 + Math.sin(t * 7.5) * 0.24;
    // Wooden table ledge
    ctx.fillStyle = '#7a4b2a';
    ctx.strokeStyle = '#181422';
    ctx.lineWidth = 5;
    ctx.fillRect(-74, 24, 96, 16);
    ctx.strokeRect(-74, 24, 96, 16);
    // Orange cat paw nudging from left
    ctx.fillStyle = '#f09438';
    ctx.beginPath();
    ctx.roundRect(-72, -10, 48, 28, 12);
    ctx.fill(); ctx.stroke();
    // Tipping golden goblet on the edge!
    ctx.save();
    ctx.translate(22, 16);
    ctx.rotate(tip);
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath();
    ctx.moveTo(-18, -46); ctx.lineTo(18, -46);
    ctx.lineTo(10, -14); ctx.lineTo(-10, -14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(-4, -14, 8, 22); ctx.strokeRect(-4, -14, 8, 22);
    ctx.fillRect(-16, 6, 32, 8); ctx.strokeRect(-16, 6, 32, 8);
    ctx.restore();
    // Tiny comical motion arc lines
    ctx.strokeStyle = '#ff5a5f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(38, -20, 18, -1.2, 0.4); ctx.stroke();
  } else if (kind === 'baby_cry_meow') {
    // Stylized soundwave icon linking a cat silhouette to a glowing frequency wave + royal crown!
    const pulse = 1.0 + Math.sin(t * 10) * 0.08;
    ctx.scale(pulse, pulse);
    // Orange cat head icon on left
    ctx.fillStyle = '#f09438';
    ctx.strokeStyle = '#181422';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-58, -12); ctx.lineTo(-64, -36); ctx.lineTo(-42, -22);
    ctx.lineTo(-22, -22); ctx.lineTo(-6, -36); ctx.lineTo(-8, -10);
    ctx.arc(-33, 6, 26, -0.3, Math.PI + 0.3);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Tiny bright soundwave arcs!
    ctx.strokeStyle = '#24b8ff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-4, 2, 16 + i * 14, -0.7, 0.7);
      ctx.stroke();
    }
    // Royal golden crown on right (cat rules the castle!)
    ctx.fillStyle = '#ffd24a';
    ctx.strokeStyle = '#181422';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(32, 22); ctx.lineTo(28, -16); ctx.lineTo(44, 0);
    ctx.lineTo(54, -22); ctx.lineTo(64, 0); ctx.lineTo(78, -16);
    ctx.lineTo(74, 22); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (kind === 'bubble_all_c') {
    // Classic childhood quiz sheet thought bubble: A B [C!] D with bold red circle!
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const letters = ['A', 'B', 'C', 'D'];
    for (let i = 0; i < 4; i++) {
      const lx = -54 + i * 36;
      ctx.fillStyle = i === 2 ? '#e52538' : '#3a4052';
      ctx.fillText(letters[i], lx, 2);
      if (i === 2) {
        ctx.strokeStyle = '#e52538';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(lx, 1, 21 + Math.sin(t * 14) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (kind === 'bubble_true_false_c') {
    // Hilarious cartoon thought bubble: TRUE / FALSE with Mermer's crooked hand-drawn "(C)"!
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#3a4052';
    ctx.fillText('T   F', -34, -4);
    ctx.strokeStyle = '#e52538';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(46, -2, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e52538';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('C!', 46, 0);
  }
  ctx.restore();
}

function drawThoughtBubble(ctx, bx, by, scale, tailDir, iconKind, t) {
  if (scale <= 0.02) return;
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(scale, scale);

  // Trailing thought dots curving down toward character head
  const dots = [
    { x: tailDir * 54, y: 112, r: 22 },
    { x: tailDir * 82, y: 150, r: 14 },
    { x: tailDir * 102, y: 178, r: 9 },
  ];
  for (const d of dots) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#181424';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Puffy white cartoon thought cloud with crisp ink border
  const puffs = [
    [-78, 8, 54], [-34, -36, 58], [32, -38, 60],
    [82, 4, 52], [44, 42, 52], [-34, 44, 54],
  ];
  // Outer ink stroke pass
  ctx.fillStyle = '#181424';
  for (const [px, py, pr] of puffs) {
    ctx.beginPath(); ctx.arc(px, py, pr + 7, 0, Math.PI * 2); ctx.fill();
  }
  // Inner crisp white cloud fill
  ctx.fillStyle = '#ffffff';
  for (const [px, py, pr] of puffs) {
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillRect(-74, -34, 148, 72);

  // Mini cartoon illustration inside cloud!
  drawMiniIllustration(ctx, iconKind, 0, 2, t);
  ctx.restore();
}

/**
 * Draw 2D comic overlays (thought bubbles, anime speed-lines, impact starburst)
 * onto the 2D HUD canvas above Three.js WebGL!
 */
export function drawComicOverlay2D(ctx, W, H, t, cues = {}) {
  // 1. Anime Radial Speed-Lines around frame edge!
  if (cues.speedLines && cues.speedLines > 0.02) {
    const alpha = clamp(cues.speedLines, 0, 1);
    const col = cues.speedColor || 'rgba(255, 250, 232, 0.72)';
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(W * 0.5, H * 0.46);
    const nLines = 44;
    for (let i = 0; i < nLines; i++) {
      const a = (i / nLines) * Math.PI * 2 + Math.floor(t * 20) * 0.09;
      const rIn = (W * 0.36) + hash1(i * 19.3 + Math.floor(t * 18)) * (W * 0.16);
      const rOut = Math.hypot(W, H) * 0.72;
      const wHalf = 0.008 + hash1(i * 7.7) * 0.014;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      ctx.lineTo(Math.cos(a - wHalf) * rOut, Math.sin(a - wHalf) * rOut);
      ctx.lineTo(Math.cos(a + wHalf) * rOut, Math.sin(a + wHalf) * rOut);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. White/Gold Graphic Impact Starburst Flash (2-4 frames on clash/boom!)
  if (cues.impactFlash && cues.impactFlash > 0.02) {
    const f = clamp(cues.impactFlash, 0, 1);
    const cx = (cues.impactX ?? 0.5) * W;
    const cy = (cues.impactY ?? 0.45) * H;
    ctx.save();
    ctx.globalAlpha = f * 0.92;
    ctx.translate(cx, cy);
    ctx.fillStyle = '#fff9df';
    ctx.beginPath();
    const spikes = 16;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 + 0.12;
      const r = i % 2 === 0 ? W * (0.48 + 0.24 * f) : W * (0.12 + 0.06 * f);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3. Stylized Anime Motion-Arc Smear Streaks (skips sluggish fast travel WITH ART!)
  if (cues.smearArc && cues.smearArc.alpha > 0.02) {
    const s = cues.smearArc;
    ctx.save();
    ctx.globalAlpha = clamp(s.alpha, 0, 1);
    ctx.translate(s.x * W, s.y * H);
    ctx.rotate(s.rot || 0);
    const col = s.color || '#fff3c4';
    const ink = s.ink || '#161224';
    for (let k = -1; k <= 1; k++) {
      const r = (s.radius || 180) + k * 26;
      const a0 = s.a0 ?? -0.85;
      const a1 = s.a1 ?? 0.65;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 18 - Math.abs(k) * 4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, r, a0, a1); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 10 - Math.abs(k) * 2;
      ctx.beginPath(); ctx.arc(0, 0, r, a0 + 0.04, a1 - 0.04); ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Floating Cartoon Thought Bubble!
  if (cues.thoughtBubble && cues.thoughtBubble.scale > 0.02) {
    const tb = cues.thoughtBubble;
    drawThoughtBubble(
      ctx,
      tb.x * W,
      tb.y * H,
      tb.scale * (W / 1080),
      tb.tailDir ?? -1,
      tb.icon || 'broken_twig_fail',
      t
    );
  }
}
