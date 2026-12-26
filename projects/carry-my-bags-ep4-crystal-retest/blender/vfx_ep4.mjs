// ============================================================================
// Episode 4 Cycles-Fast Cinema Qi & Lightning Halberd VFX Engine (`vfx_ep4.mjs`)
// ============================================================================
// Built on our proven zero-blowout Ep 3 v3 Cycles shader set (`arc`, `flame`,
// `qi_orb`, thin band-pass `shock_ring`, Fresnel `ghost`, curved 6-vert `petal`,
// `smoke`, `star_flare`) + brand-new Episode 4 signature VFX:
//   - Awakening Crystal Gold Detonation Pulse & 5-Petal Seal Halo
//   - A-Rank Violet-Blue Storm Halberd Crescent Sweep & Crackling 3D Lightning Bolts
//   - Two-Finger Barehand Catch Cyan Ghost Afterimage + Gold Qi Surge Rings climbing shaft!
//   - Translucent Fresnel Violet Storm-Dome (ZERO opaque dome or screen blowout!)
//   - Helical Golden Mount Hua Palm Qi Vortex + Thin Band-Pass Dual Collision Shockwave!
//   - 40 Curved Notched Crimson-Gold Plum Petals & 22 Tapered Spark Needles
// ============================================================================
import * as T from 'three';

function makeCurvedCrescentGeo(rInner, rOuter, arcRad = Math.PI * 0.92, segs = 28) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = -arcRad * 0.5 + u * arcRad;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const wMod = Math.sin(u * Math.PI) ** 0.45;
    const ri = rOuter - (rOuter - rInner) * Math.max(0.15, wMod);
    const lift = Math.sin(u * Math.PI) * 0.14;
    pos.push(ca * ri, lift, sa * ri);
    uv.push(u, 0.0);
    pos.push(ca * rOuter, 0.0, sa * rOuter);
    uv.push(u, 1.0);
    if (i < segs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, d, a, d, c);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function makeHelixRibbonGeo(radius = 0.40, height = 1.12, turns = 1.8, width = 0.10, segs = 34, phase = 0) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = u * Math.PI * 2 * turns + phase;
    const r = radius * (0.45 + 0.65 * Math.sin(u * Math.PI));
    const y = u * height;
    const w = width * Math.sin(u * Math.PI);
    const cx = Math.cos(ang) * r;
    const cz = Math.sin(ang) * r;
    pos.push(cx, y - w * 0.5, cz);
    uv.push(u, 0.0);
    pos.push(cx * 1.12, y + w * 0.5, cz * 1.12);
    uv.push(u, 1.0);
    if (i < segs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, d, a, d, c);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function make4PointStarGeo(lenA = 1.2, lenB = 0.72, thick = 0.12) {
  const pos = [], uv = [], idx = [];
  const addDiamond = (rx, ry, rotZ) => {
    const base = pos.length / 3;
    const c = Math.cos(rotZ), s = Math.sin(rotZ);
    const pts = [[0, ry], [rx, 0], [0, -ry], [-rx, 0]];
    for (const [x, y] of pts) pos.push(x * c - y * s, x * s + y * c, 0);
    uv.push(0.5, 1.0, 1.0, 0.5, 0.5, 0.0, 0.0, 0.5);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  addDiamond(thick, lenA, 0);
  addDiamond(thick * 0.85, lenB, Math.PI * 0.5);
  addDiamond(thick * 0.55, lenB * 0.65, Math.PI * 0.25);
  addDiamond(thick * 0.55, lenB * 0.65, -Math.PI * 0.25);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function makeCurvedPetalGeo(size = 0.20) {
  const w = size * 0.55, h = size;
  const pos = new Float32Array([
    0, -h * 0.45, 0.02,
    -w, 0.0, -0.02,
    -w * 0.55, h * 0.55, 0.03,
    0, h * 0.38, 0.01,
    w * 0.55, h * 0.55, 0.03,
    w, 0.0, -0.02,
  ]);
  const uv = new Float32Array([0.5, 0, 0, 0.45, 0.25, 1, 0.5, 0.8, 0.75, 1, 1, 0.45]);
  const idx = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5];
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function makeZigZagBoltGeo(length = 2.6, amp = 0.22, segs = 8, seed = 1) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const env = Math.sin(u * Math.PI);
    const ox = Math.sin(i * 4.7 + seed * 11.3) * amp * env;
    const oy = Math.cos(i * 6.1 + seed * 7.9) * amp * env;
    pts.push(new T.Vector3(ox, oy, u * length));
  }
  return new T.TubeGeometry(new T.CatmullRomCurve3(pts), segs * 2, 0.030, 5, false);
}

function makeShaderMat(name, shaderKind, colorHex, opacity = 0.9) {
  const m = new T.MeshBasicMaterial({
    name,
    color: colorHex,
    transparent: true,
    opacity,
    side: T.DoubleSide,
  });
  m.userData.shader = shaderKind;
  return m;
}

export function buildAllEp4VFX(scene) {
  const root = new T.Group();
  root.name = 'Ep4_Qi_Lightning_VFX';
  scene.add(root);

  const vfx = { root };

  // 1. HELICAL GOLDEN MOUNT HUA PALM QI VORTEX (Sc 11B Counter!)
  {
    const g = new T.Group();
    g.name = 'PalmQiVortex';
    g.visible = false;
    const mOrb = makeShaderMat('PalmQiOrb', 'qi_orb', 0xffaa1c, 0.84);
    const orb = new T.Mesh(new T.IcosahedronGeometry(0.20, 2), mOrb);
    g.add(orb);
    const mRib1 = makeShaderMat('PalmQiRib1', 'arc', 0xff9816, 0.92);
    const mRib2 = makeShaderMat('PalmQiRib2', 'arc', 0xffd442, 0.88);
    const rib1 = new T.Mesh(makeHelixRibbonGeo(0.38, 1.04, 1.75, 0.10, 32, 0), mRib1);
    const rib2 = new T.Mesh(makeHelixRibbonGeo(0.46, 1.16, 1.65, 0.085, 32, Math.PI), mRib2);
    g.add(rib1, rib2);
    const mShell = makeShaderMat('PalmQiShell', 'flame', 0xffa018, 0.56);
    const shell = new T.Mesh(new T.CylinderGeometry(0.06, 0.28, 0.88, 18, 6, true), mShell);
    shell.position.y = 0.40;
    g.add(shell);
    const petGeo = makeCurvedPetalGeo(0.12);
    const mPet = makeShaderMat('PalmQiPetal', 'petal', 0xff5a8e, 0.94);
    const orbPetals = [];
    for (let i = 0; i < 8; i++) {
      const p = new T.Mesh(petGeo, mPet);
      g.add(p);
      orbPetals.push(p);
    }
    root.add(g);
    vfx.palmQi = { group: g, orb, rib1, rib2, shell, orbPetals, mOrb, mRib1, mRib2, mShell };
  }

  // 2. CYAN FLASH SIDESTEP AFTERIMAGE (Sc 09 Two-Finger Spear Catch!)
  {
    const g = new T.Group();
    g.name = 'CyanSidestepVFX';
    g.visible = false;
    const ghosts = [];
    for (let i = 0; i < 2; i++) {
      const gg = new T.Group();
      const gm = makeShaderMat(`CyanGhost_${i}`, 'ghost', 0x00d0ff, 0.36 - i * 0.12);
      const torso = new T.Mesh(new T.BoxGeometry(1.32, 1.52, 0.70), gm);
      torso.position.set(0, 2.85, 0.1);
      const head = new T.Mesh(new T.BoxGeometry(1.00, 1.04, 1.00), gm);
      head.position.set(0, 4.18, 0.24);
      const armL = new T.Mesh(new T.BoxGeometry(0.44, 1.40, 0.44), gm);
      armL.position.set(-0.92, 2.65, -0.20);
      const armR = new T.Mesh(new T.BoxGeometry(0.44, 1.40, 0.44), gm);
      armR.position.set(0.92, 2.95, 0.42);
      const legL = new T.Mesh(new T.BoxGeometry(0.54, 1.62, 0.54), gm);
      legL.position.set(-0.42, 1.02, 0.40);
      const legR = new T.Mesh(new T.BoxGeometry(0.54, 1.62, 0.54), gm);
      legR.position.set(0.42, 0.96, -0.35);
      gg.add(torso, head, armL, armR, legL, legR);
      g.add(gg);
      ghosts.push({ group: gg, mat: gm });
    }
    root.add(g);
    vfx.cyanSidestep = { group: g, ghosts };
  }

  // 3. LIGHTNING HALBERD CRESCENT SWEEP & VIOLET STORM-DOME (Sc 06, 09, 10, 11!)
  {
    const mHalbArc = makeShaderMat('HalberdSweepArc', 'arc', 0x8656ff, 0.0);
    const halbArc = new T.Mesh(makeCurvedCrescentGeo(1.8, 4.3, Math.PI * 1.18, 32), mHalbArc);
    halbArc.name = 'HalberdSweepArc';
    halbArc.visible = false;
    root.add(halbArc);
    vfx.halberdArc = { mesh: halbArc, mat: mHalbArc };

    const mHalbInner = makeShaderMat('HalberdSweepInner', 'arc', 0x42e4ff, 0.0);
    const halbInner = new T.Mesh(makeCurvedCrescentGeo(2.5, 4.1, Math.PI * 1.08, 28), mHalbInner);
    halbInner.name = 'HalberdSweepInner';
    halbInner.visible = false;
    root.add(halbInner);
    vfx.halberdArcInner = { mesh: halbInner, mat: mHalbInner };

    // Translucent Fresnel Violet Storm-Dome (uses clean `ghost` rim shader so faces inside stay 100% readable!)
    const mDome = makeShaderMat('VioletStormDomeMat', 'ghost', 0x7c4cff, 0.0);
    const dome = new T.Mesh(new T.SphereGeometry(5.6, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), mDome);
    dome.name = 'VioletStormDome';
    dome.visible = false;
    root.add(dome);
    vfx.stormDome = { mesh: dome, mat: mDome };
  }

  // 4. 3D CRACKLING LIGHTNING & GOLDEN QI SURGE BOLTS (6x Zig-Zag Tubes!)
  {
    vfx.bolts = [];
    for (let i = 0; i < 6; i++) {
      const col = i < 4 ? 0x8a5cff : 0xffcc3c;
      const mat = makeShaderMat(`Bolt_${i}`, 'qi_orb', col, 0.92);
      const mesh = new T.Mesh(makeZigZagBoltGeo(2.4 + (i % 3) * 0.6, 0.20, 8, i + 2), mat);
      mesh.visible = false;
      root.add(mesh);
      vfx.bolts.push({ mesh, mat });
    }
  }

  // 5. GOLDEN QI SURGE RINGS RACING UP KAEL'S HALBERD SHAFT (Sc 09!) + THIN BAND-PASS SHOCK RINGS!
  {
    vfx.surgeRings = [];
    for (let i = 0; i < 3; i++) {
      const mat = makeShaderMat(`GoldSurgeRing_${i}`, 'qi_orb', 0xffcc38, 0.92);
      const mesh = new T.Mesh(new T.TorusGeometry(0.28 + i * 0.06, 0.045, 8, 22), mat);
      mesh.visible = false;
      root.add(mesh);
      vfx.surgeRings.push({ mesh, mat });
    }

    // Primary & Secondary Thin Band-Pass Radial Shockwave Rings (ZERO opaque beige disc!)
    const mShockGold = makeShaderMat('ShockRingGold', 'shock_ring', 0xffd052, 0.0);
    const shockGold = new T.Mesh(new T.RingGeometry(1.22, 1.85, 44), mShockGold);
    shockGold.name = 'ShockRingGold';
    shockGold.visible = false;
    root.add(shockGold);
    vfx.shockGold = { mesh: shockGold, mat: mShockGold };

    const mShockVio = makeShaderMat('ShockRingViolet', 'shock_ring', 0x7c52ff, 0.0);
    const shockVio = new T.Mesh(new T.RingGeometry(1.22, 1.85, 44), mShockVio);
    shockVio.name = 'ShockRingViolet';
    shockVio.visible = false;
    root.add(shockVio);
    vfx.shockViolet = { mesh: shockVio, mat: mShockVio };
  }

  // 6. 5-PETAL SEAL GOLDEN BACKLIGHT HALO (Sc 08 & Sc 13!)
  {
    const mHalo = makeShaderMat('SealHaloMat', 'shock_ring', 0xffc438, 0.0);
    const halo = new T.Mesh(new T.RingGeometry(1.12, 1.92, 44), mHalo);
    halo.name = 'MountHuaSealHalo';
    halo.visible = false;
    root.add(halo);
    vfx.sealHalo = { mesh: halo, mat: mHalo };
  }

  // 7. 4-POINT ANIME STAR IMPACT FLARES (x2) + 22 TAPERED SPARK NEEDLES
  {
    vfx.starFlares = [];
    for (let i = 0; i < 2; i++) {
      const mat = makeShaderMat(`ImpactStar_${i}`, 'star_flare', i === 0 ? 0xffd658 : 0x7a5cff, 0.0);
      const mesh = new T.Mesh(make4PointStarGeo(0.84, 0.52, 0.09), mat);
      mesh.visible = false;
      root.add(mesh);
      vfx.starFlares.push({ mesh, mat });
    }

    const sparkGeo = new T.ConeGeometry(0.015, 0.28, 4);
    const mSpark = makeShaderMat('ImpactSparkMat', 'qi_orb', 0xffcc42, 0.90);
    vfx.sparks = [];
    for (let i = 0; i < 22; i++) {
      const sp = new T.Mesh(sparkGeo, mSpark);
      sp.visible = false;
      const a1 = (i / 22) * Math.PI * 2 + (i % 3) * 0.25;
      const elev = -0.30 + ((i * 7) % 11) * 0.11;
      sp.userData = {
        dir: new T.Vector3(Math.cos(a1) * Math.cos(elev), Math.sin(elev) + 0.34, Math.sin(a1) * Math.cos(elev)).normalize(),
        spd: 5.2 + (i % 6) * 2.1,
      };
      root.add(sp);
      vfx.sparks.push(sp);
    }
    vfx.sparkMat = mSpark;
  }

  // 8. 40 CURVED NOTCHED MOUNT HUA PLUM-BLOSSOM PETALS + 12 SOFT DUST/MIST PUFFS
  {
    const petGeo = makeCurvedPetalGeo(0.22);
    const mPet = makeShaderMat('HeroPlumPetalMat', 'petal', 0xff467e, 0.92);
    vfx.heroPetals = [];
    for (let i = 0; i < 40; i++) {
      const p = new T.Mesh(petGeo, mPet);
      p.visible = false;
      const ang = (i / 40) * Math.PI * 2 + (i % 5) * 0.3;
      p.userData = {
        ang,
        rad: 0.9 + (i % 7) * 0.58,
        yOff: (i % 9) * 0.42 - 0.6,
        spd: 1.5 + (i % 5) * 0.45,
        spin: 2.2 + (i % 4) * 1.1,
      };
      root.add(p);
      vfx.heroPetals.push(p);
    }
    vfx.heroPetalMat = mPet;

    const smGeo = new T.IcosahedronGeometry(0.62, 2);
    const mSmoke = makeShaderMat('MarbleDustMat', 'smoke', 0xe6dfd6, 0.0);
    vfx.smokePuffs = [];
    for (let i = 0; i < 12; i++) {
      const sm = new T.Mesh(smGeo, mSmoke);
      sm.visible = false;
      sm.userData = { ang: (i / 12) * Math.PI * 2, spd: 1.6 + (i % 4) * 0.75 };
      root.add(sm);
      vfx.smokePuffs.push(sm);
    }
    vfx.smokeMat = mSmoke;
  }

  vfx.resetAll = () => {
    vfx.palmQi.group.visible = false;
    vfx.cyanSidestep.group.visible = false;
    vfx.halberdArc.mesh.visible = false;
    vfx.halberdArcInner.mesh.visible = false;
    vfx.stormDome.mesh.visible = false;
    vfx.shockGold.mesh.visible = false;
    vfx.shockViolet.mesh.visible = false;
    vfx.sealHalo.mesh.visible = false;
    for (const b of vfx.bolts) b.mesh.visible = false;
    for (const r of vfx.surgeRings) r.mesh.visible = false;
    for (const st of vfx.starFlares) st.mesh.visible = false;
    for (const sp of vfx.sparks) sp.visible = false;
    for (const p of vfx.heroPetals) p.visible = false;
    for (const sm of vfx.smokePuffs) sm.visible = false;
  };

  return vfx;
}
