// ============================================================================
// Part 3 v2 Cycles-Fast Cinema Qi & Combat VFX Engine (`vfx_qi.mjs`)
// ============================================================================
// Replaces ALL cheap flat decals/hoops/cones/toothpicks with layered,
// UV-driven procedural meshes wired directly to upgraded Blender 5.3 shaders:
//   - Helical Golden Mount Hua Palm Qi Vortex (orb + 2 twisting ribbons + flame + orbiting petals)
//   - Curved Volumetric Cyan Arrival Streak + 3 Fading Ghost Afterimage Silhouettes
//   - Tapered Anime Crescent Slash & Crimson-Gold Plum-Blossom Kick Smears
//   - Continuous Fading Motion-Smear Ribbons + Jagged 3D Qi Lightning Arcs
//   - Piercing Exit-Wound Golden Qi Lance + Feathered Radial Shockwave Dome
//   - 4-Point Anime Star Impact Flares + Tapered Glowing Spark Needles
//   - Billowing Steam Hiss & Volcanic Smoke Plumes + 40 Visible 3D Curved Plum Petals
// ============================================================================
import * as T from 'three';

function makeCurvedCrescentGeo(rInner, rOuter, arcRad = Math.PI * 0.88, segs = 28) {
  // Curved conical anime slash ribbon with U in [0..1] along swing arc, V in [0..1] inner->outer!
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = -arcRad * 0.5 + u * arcRad;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    // Taper radial thickness cleanly at leading tip and feathered tail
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

function makeHelixRibbonGeo(radius = 0.42, height = 1.15, turns = 1.85, width = 0.11, segs = 36, phase = 0) {
  const pos = [];
  const uv = [];
  const idx = [];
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

function make4PointStarGeo(lenA = 1.6, lenB = 1.0, thick = 0.18) {
  // Crossed tapered diamond star flare (classic high-budget anime impact glint!)
  const pos = [];
  const uv = [];
  const idx = [];
  const addDiamond = (rx, ry, rotZ) => {
    const base = pos.length / 3;
    const c = Math.cos(rotZ), s = Math.sin(rotZ);
    const pts = [[0, ry], [rx, 0], [0, -ry], [-rx, 0]];
    for (const [x, y] of pts) {
      pos.push(x * c - y * s, x * s + y * c, 0);
    }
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

function makeCurvedPetalGeo(size = 0.16) {
  // Notched curved Mount Hua 5-point plum blossom petal (actually visible at 1080p!)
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

function makeZigZagBoltGeo(length = 3.2, amp = 0.24, segs = 8, seed = 1) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const env = Math.sin(u * Math.PI);
    const ox = Math.sin(i * 4.7 + seed * 11.3) * amp * env;
    const oy = Math.cos(i * 6.1 + seed * 7.9) * amp * env;
    pts.push(new T.Vector3(ox, oy, u * length));
  }
  const curve = new T.CatmullRomCurve3(pts);
  return new T.TubeGeometry(curve, segs * 2, 0.032, 5, false);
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

export function buildAllQiVFX(scene) {
  const root = new T.Group();
  root.name = 'Qi_Combat_VFX';
  scene.add(root);

  const vfx = { root };

  // 1. HELICAL GOLDEN MOUNT HUA PALM QI VORTEX (Sc 11B & Sc 15B/C!)
  {
    const g = new T.Group();
    g.name = 'PalmQiVortex';
    g.visible = false;
    const mOrb = makeShaderMat('PalmQiOrb', 'qi_orb', 0xff9e18, 0.82);
    const orb = new T.Mesh(new T.IcosahedronGeometry(0.19, 2), mOrb);
    g.add(orb);
    const mRib1 = makeShaderMat('PalmQiRib1', 'arc', 0xff9414, 0.90);
    const mRib2 = makeShaderMat('PalmQiRib2', 'arc', 0xffcc38, 0.86);
    const rib1 = new T.Mesh(makeHelixRibbonGeo(0.36, 0.98, 1.75, 0.10, 32, 0), mRib1);
    const rib2 = new T.Mesh(makeHelixRibbonGeo(0.44, 1.12, 1.65, 0.085, 32, Math.PI), mRib2);
    g.add(rib1, rib2);
    const mShell = makeShaderMat('PalmQiShell', 'flame', 0xff9812, 0.56);
    const shell = new T.Mesh(new T.CylinderGeometry(0.05, 0.28, 0.84, 18, 6, true), mShell);
    shell.position.y = 0.38;
    g.add(shell);
    // 8 orbiting glowing rose-gold Mount Hua petals right inside the palm vortex!
    const petalGeo = makeCurvedPetalGeo(0.11);
    const mPet = makeShaderMat('PalmQiPetal', 'petal', 0xff88aa, 0.92);
    const orbPetals = [];
    for (let i = 0; i < 8; i++) {
      const p = new T.Mesh(petalGeo, mPet);
      g.add(p);
      orbPetals.push(p);
    }
    root.add(g);
    vfx.palmQi = { group: g, orb, rib1, rib2, shell, orbPetals, mOrb, mRib1, mRib2, mShell };
  }

  // 2. SLEEK CYAN FLASH SPEED-RIBBONS + 3 R15-PROPORTIONED TRANSLUCENT GHOST AFTERIMAGES (Sc 13C!)
  {
    const g = new T.Group();
    g.name = 'CyanArrivalVFX';
    g.visible = false;
    // 3 thin aerodynamic cyan energy ribbons trailing cleanly behind shoulder/boot height toward (-X, +Z) (NEVER between camera & Gary!)
    const streakMats = [];
    const streakCurves = [
      [new T.Vector3(-2.6, 3.4, 6.2), new T.Vector3(-1.6, 3.1, 3.8), new T.Vector3(-0.7, 2.9, 1.8), new T.Vector3(-0.1, 2.7, 0.2)],
      [new T.Vector3(-2.4, 2.2, 6.4), new T.Vector3(-1.4, 2.1, 3.9), new T.Vector3(-0.6, 2.0, 1.8), new T.Vector3(-0.1, 1.9, 0.2)],
      [new T.Vector3(-2.8, 1.0, 5.8), new T.Vector3(-1.7, 1.0, 3.5), new T.Vector3(-0.7, 0.9, 1.6), new T.Vector3(-0.1, 0.8, 0.2)],
    ];
    for (let si = 0; si < streakCurves.length; si++) {
      const curve = new T.CatmullRomCurve3(streakCurves[si]);
      const mS = makeShaderMat(`CyanStreak_${si}`, 'arc', si === 1 ? 0x0ec8ff : 0x00a8f0, 0.72);
      const mesh = new T.Mesh(new T.TubeGeometry(curve, 24, si === 1 ? 0.068 : 0.046, 6, false), mS);
      g.add(mesh);
      streakMats.push(mS);
    }
    // 3 crisp translucent R15-proportioned electric-cyan ghost silhouettes (`ghost` shader: silky rim glow, NEVER white blowout!)
    const ghosts = [];
    for (let i = 0; i < 3; i++) {
      const gg = new T.Group();
      const gm = makeShaderMat(`CyanGhost_${i}`, 'ghost', 0x00c8ff, 0.34 - i * 0.09);
      const torso = new T.Mesh(new T.BoxGeometry(1.35, 1.55, 0.72), gm);
      torso.position.set(0, 2.85, 0.15);
      torso.rotation.x = 0.28;
      const head = new T.Mesh(new T.BoxGeometry(1.02, 1.06, 1.02), gm);
      head.position.set(0, 4.18, 0.40);
      const armL = new T.Mesh(new T.BoxGeometry(0.46, 1.42, 0.46), gm);
      armL.position.set(-0.92, 2.65, -0.25);
      armL.rotation.x = 0.65;
      const armR = new T.Mesh(new T.BoxGeometry(0.46, 1.42, 0.46), gm);
      armR.position.set(0.92, 2.95, 0.55);
      armR.rotation.x = -0.85;
      const legL = new T.Mesh(new T.BoxGeometry(0.56, 1.65, 0.56), gm);
      legL.position.set(-0.42, 1.02, 0.48);
      legL.rotation.x = -0.52;
      const legR = new T.Mesh(new T.BoxGeometry(0.56, 1.65, 0.56), gm);
      legR.position.set(0.42, 0.96, -0.45);
      legR.rotation.x = 0.58;
      gg.add(torso, head, armL, armR, legL, legR);
      g.add(gg);
      ghosts.push({ group: gg, mat: gm });
    }
    root.add(g);
    vfx.cyanArrival = { group: g, streakMats, mStreak: streakMats[0], ghosts };
  }

  // 3. TAPERED ANIME SLASH ARCS (Briggs Gold, Boss Crimson, Gary Plum-Blossom Crimson-Gold!)
  {
    const makeArc = (name, col, rIn, rOut, rad) => {
      const mat = makeShaderMat(name, 'arc', col, 0.0);
      const mesh = new T.Mesh(makeCurvedCrescentGeo(rIn, rOut, rad, 30), mat);
      mesh.name = name;
      mesh.visible = false;
      root.add(mesh);
      return { mesh, mat };
    };
    vfx.briggsArc = makeArc('BriggsSlashArc', 0xffd658, 1.4, 3.6, Math.PI * 0.86);
    vfx.bossArc = makeArc('BossCleaverArc', 0xff5a28, 3.6, 8.8, Math.PI * 0.78);
    // Plum-Blossom Kick Dual Crescent: inner blazing gold + outer crimson-rose sweep!
    vfx.plumArcOuter = makeArc('PlumKickArcOuter', 0xff3c78, 1.6, 4.4, Math.PI * 1.15);
    vfx.plumArcInner = makeArc('PlumKickArcInner', 0xffdf72, 2.4, 4.1, Math.PI * 1.05);
  }

  // 4. SC 15 QI BLITZ SMEAR RIBBONS & FLICKERING 3D QI LIGHTNING ARCS!
  {
    vfx.smearRibbons = [];
    for (let i = 0; i < 4; i++) {
      const col = i % 2 === 0 ? 0x38ecff : 0xffd252;
      const mat = makeShaderMat(`QiSmear_${i}`, 'arc', col, 0.85);
      const mesh = new T.Mesh(makeCurvedCrescentGeo(0.75, 2.25, Math.PI * 0.92, 22), mat);
      mesh.visible = false;
      root.add(mesh);
      vfx.smearRibbons.push({ mesh, mat });
    }
    vfx.qiBolts = [];
    for (let i = 0; i < 6; i++) {
      const col = i % 2 === 0 ? 0x4ef2ff : 0xffe474;
      const mat = makeShaderMat(`QiBolt_${i}`, 'qi_orb', col, 0.95);
      const mesh = new T.Mesh(makeZigZagBoltGeo(2.8 + (i % 3) * 0.8, 0.26, 8, i + 1), mat);
      mesh.visible = false;
      root.add(mesh);
      vfx.qiBolts.push({ mesh, mat });
    }
  }

  // 5. SHOWSTOPPING 15C PIERCING EXIT-WOUND GOLDEN QI LANCE + FEATHERED SHOCK DOME!
  {
    const g = new T.Group();
    g.name = 'FinaleQiBeam';
    g.visible = false;
    const mCore = makeShaderMat('QiBeamCore', 'qi_orb', 0xfff2b0, 0.98);
    const mOuter = makeShaderMat('QiBeamOuter', 'flame', 0xffae1e, 0.88);
    const core = new T.Mesh(new T.CylinderGeometry(0.42, 0.62, 18.0, 16, 1, true), mCore);
    core.rotation.x = Math.PI * 0.5;
    core.position.z = -8.5;
    const outer = new T.Mesh(new T.CylinderGeometry(0.95, 1.65, 18.5, 18, 4, true), mOuter);
    outer.rotation.x = Math.PI * 0.5;
    outer.position.z = -8.5;
    // Blazing golden exit-wound flare erupting out the Goblin King's back (z = -3.4)!
    const exitFlare = new T.Mesh(new T.CylinderGeometry(0.55, 2.35, 3.8, 18, 2, true), mOuter);
    exitFlare.rotation.x = Math.PI * 0.5;
    exitFlare.position.z = -4.8;
    g.add(core, outer, exitFlare);
    root.add(g);
    vfx.qiBeam = { group: g, core, outer, exitFlare, mCore, mOuter };

    // Crisp Thin Feathered Radial Shockwave Ring (100% transparent center — NEVER a beige wall!)
    const mShock = makeShaderMat('ShockwaveRingMat', 'shock_ring', 0xffd668, 0.0);
    const shock = new T.Mesh(new T.RingGeometry(1.22, 1.85, 44), mShock);
    shock.name = 'ShockwaveDisc';
    shock.visible = false;
    root.add(shock);
    vfx.shockRing = { mesh: shock, mat: mShock };

    // Secondary Cyan/Gold Shock Cone (for 07A backhand air-wave & 15C palm blast — translucent, NEVER opaque beige tape!)
    const mCone = makeShaderMat('AirWaveConeMat', 'shock_ring', 0xffe4a8, 0.0);
    const cone = new T.Mesh(new T.CylinderGeometry(0.6, 3.6, 2.8, 28, 1, true), mCone);
    cone.name = 'AirShockCone';
    cone.visible = false;
    root.add(cone);
    vfx.airCone = { mesh: cone, mat: mCone };
  }

  // 6. CRISP 4-POINT ANIME STAR IMPACT FLARES (x2) + 22 FINE TAPERED SPARK NEEDLES!
  {
    vfx.starFlares = [];
    for (let i = 0; i < 2; i++) {
      const mat = makeShaderMat(`ImpactStar_${i}`, 'star_flare', i === 0 ? 0xffd658 : 0x42ecff, 0.0);
      const mesh = new T.Mesh(make4PointStarGeo(0.78, 0.48, 0.085), mat);
      mesh.visible = false;
      root.add(mesh);
      vfx.starFlares.push({ mesh, mat });
    }

    const sparkGeo = new T.ConeGeometry(0.014, 0.28, 4);
    const mSpark = makeShaderMat('ImpactSparkMat', 'qi_orb', 0xffc842, 0.90);
    vfx.sparks = [];
    for (let i = 0; i < 22; i++) {
      const sp = new T.Mesh(sparkGeo, mSpark);
      sp.visible = false;
      const a1 = (i / 22) * Math.PI * 2 + (i % 3) * 0.25;
      const elev = -0.35 + ((i * 7) % 11) * 0.12;
      sp.userData = {
        dir: new T.Vector3(Math.cos(a1) * Math.cos(elev), Math.sin(elev) + 0.32, Math.sin(a1) * Math.cos(elev)).normalize(),
        spd: 5.5 + (i % 6) * 2.2,
      };
      root.add(sp);
      vfx.sparks.push(sp);
    }
    vfx.sparkMat = mSpark;
  }

  // 7. HERO 3D SWIRLING MOUNT HUA PLUM-BLOSSOM PETALS (40 curved notched crimson-rose petals!)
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
        spd: 3.2 + (i % 7) * 1.15,
        vy: 1.5 + (i % 5) * 0.85,
        spin: 3.5 + (i % 4) * 1.8,
        scale: 0.78 + (i % 4) * 0.22,
      };
      root.add(p);
      vfx.heroPetals.push(p);
    }
    vfx.heroPetalMat = mPet;
  }

  // 8. BILLOWING SMOKE / DUST / STEAM PLUMES (12 soft Fresnel translucent clouds!)
  {
    const smokeGeo = new T.IcosahedronGeometry(1.0, 2);
    vfx.smokeClouds = [];
    for (let i = 0; i < 12; i++) {
      const mat = makeShaderMat(`SmokeCloud_${i}`, 'smoke', 0x2c2224, 0.0);
      const m = new T.Mesh(smokeGeo, mat);
      m.visible = false;
      root.add(m);
      vfx.smokeClouds.push({ mesh: m, mat });
    }
  }

  return vfx;
}

/** Hide/reset all transient VFX cleanly before evaluating each frame! */
export function resetAllQiVFX(vfx) {
  vfx.palmQi.group.visible = false;
  vfx.cyanArrival.group.visible = false;
  vfx.briggsArc.mesh.visible = false;
  vfx.bossArc.mesh.visible = false;
  vfx.plumArcOuter.mesh.visible = false;
  vfx.plumArcInner.mesh.visible = false;
  for (const r of vfx.smearRibbons) r.mesh.visible = false;
  for (const b of vfx.qiBolts) b.mesh.visible = false;
  vfx.qiBeam.group.visible = false;
  vfx.shockRing.mesh.visible = false;
  vfx.airCone.mesh.visible = false;
  for (const s of vfx.starFlares) s.mesh.visible = false;
  for (const sp of vfx.sparks) sp.visible = false;
  for (const p of vfx.heroPetals) p.visible = false;
  for (const c of vfx.smokeClouds) c.mesh.visible = false;
}

const _up = new T.Vector3(0, 1, 0);
/** Trigger a crisp radial burst of fine sparks + clean star glint (NEVER obscures characters!). */
export function triggerImpactBurst(vfx, origin, dt, camPos, colorHex = 0xffc842, scale = 1.0, duration = 0.34) {
  if (dt < 0 || dt > duration) return;
  const u = dt / duration;
  const sc = Math.min(1.45, scale);
  // Crisp anime star glint (first 4 frames only!)
  if (dt < 0.11) {
    const sf = vfx.starFlares[0];
    sf.mesh.visible = true;
    sf.mesh.position.copy(origin);
    sf.mesh.lookAt(camPos);
    sf.mesh.rotation.z += dt * 4.5;
    const s = sc * (0.55 + (1 - dt / 0.11) * 0.65);
    sf.mesh.scale.setScalar(s);
    sf.mat.color.setHex(colorHex);
    sf.mat.opacity = Math.max(0, 0.92 * (1 - dt / 0.11));
  }
  vfx.sparkMat.color.setHex(colorHex);
  vfx.sparkMat.opacity = Math.max(0, 0.92 * (1 - u * u));
  for (let i = 0; i < vfx.sparks.length; i++) {
    const sp = vfx.sparks[i];
    sp.visible = true;
    const d = sp.userData.dir;
    // Start 0.38m outside center so sparks frame the strike cleanly without white-out clutter!
    const dist = 0.38 * sc + sp.userData.spd * sc * dt * (1 - 0.35 * u);
    const gravY = -9.8 * dt * dt;
    sp.position.set(origin.x + d.x * dist, Math.max(0.08, origin.y + d.y * dist + gravY), origin.z + d.z * dist);
    const vel = new T.Vector3(d.x * sp.userData.spd, d.y * sp.userData.spd - 19.6 * dt, d.z * sp.userData.spd).normalize();
    sp.quaternion.setFromUnitVectors(_up, vel);
    const thin = (0.75 + 0.35 * (1 - u)) * Math.min(1.2, sc);
    sp.scale.set(thin, thin * (1.0 + (1 - u) * 0.9), thin);
  }
}
