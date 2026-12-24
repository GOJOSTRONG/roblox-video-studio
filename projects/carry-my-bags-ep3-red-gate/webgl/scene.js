// ============================================================================
// Carry My Bags — Part 3: Red Gate & The Goblin King (Ultra 60 FPS — ~112 Shots!)
// ============================================================================
// Zero-cut-off animation architecture:
//   - Every pose/turn arc completes >= 0.20s BEFORE non-match-cut boundaries!
//   - Zero frozen hero holds (> 0.45s): continuous breathing, cloak/hair sway,
//     independent Eye blinks & glances, syllable Mouth lip-sync, & spring head-bounce!
//   - Dual-layer face shader (`eyes` + `mouth` + `fx`) on ONE head mesh (zero Z-fighting!)
//   - Full-PBR 4-set world (`Set01_BlueToRedGate`, `Set02_ObsidianColosseum`,
//     `Set03_Apartment`, `Set04_NightAlley` kinetic dash transition bridge!)
//   - Continuous 60fps authored `Fight keys.csv` 4-dash + 4-hit M1 combo!
// ============================================================================
import * as THREE from 'three';
import { createR15Rig } from '../../../assets/engine/r15_rig.js';
import { buildAllEp3Sets } from './sets.js';
import { createEp3FightFX, applyDashAndM1Combo } from './ep3_fight.js';

const { sin, cos, PI, min, max, abs } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const outBack = (x) => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const seg = (t, a, b) => smooth((t - a) / max(1e-5, b - a));
const pulse = (t, c, w) => Math.exp(-(((t - c) / max(1e-4, w)) ** 2));

function setDualFace(rig, eyes, mouth, fx = 'fx_none') {
  const prev = rig._curDual;
  if (!prev || prev[0] !== eyes || prev[1] !== mouth) {
    rig._lastSwapT = rig._curT ?? -10;
  }
  rig._curDual = [eyes, mouth, fx];
}

// Natural periodic blink (~every 3.1s, 115ms closed)
function blinkEye(t, openEye, blinkEyeName, period = 3.1, offset = 0.0) {
  const cyc = (t + offset) % period;
  return cyc > period - 0.12 ? blinkEyeName : openEye;
}

// Crisp animated talking/shouting lip-sync mouth oscillation!
function talkMouth(t, closedM, midM, openM, freq = 10.5, offset = 0.0) {
  const s = sin(t * freq + offset);
  return s > 0.42 ? openM : (s > -0.15 ? midM : closedM);
}

// Subtle springy head bounce coupled to every expression swap!
function swapBouncePitch(rig, t) {
  const dt = t - (rig._lastSwapT ?? -10);
  if (dt < 0 || dt > 0.18) return 0;
  return 0.055 * (1 - dt / 0.18) * sin((dt / 0.18) * PI * 1.4) * outBack(min(1, dt / 0.09));
}

function plantStanding(rig, x, z, yaw, floorY = 0.0, stride = 0.48) {
  const cy = cos(yaw), sy = sin(yaw);
  const fL = V(x - stride * cy, floorY, z + stride * sy);
  const fR = V(x + stride * cy, floorY, z - stride * sy);
  rig.groundPelvisToFeet(fL, fR, floorY);
  rig.solveLegIK('L', fL, { floorY, footYaw: yaw - 0.08 });
  rig.solveLegIK('R', fR, { floorY, footYaw: yaw + 0.08 });
}

function applyWalk(rig, t, x, z, yaw, speed = 2.6, floorY = 0.0, leanFwd = 0.10, phase0 = 0.0) {
  const cyc = phase0 + t * speed * PI;
  const sL = max(0, sin(cyc)), sR = max(0, sin(cyc + PI));
  const swL = cos(cyc) * 0.56, swR = -cos(cyc) * 0.56;
  const bob = abs(sin(cyc)) * 0.09;
  rig._curT = t;
  rig.resetPose();
  rig.root.position.set(x, floorY, z);
  rig.root.rotation.set(0, yaw, 0);
  rig.bones.lowerTorso.position.y = 2.04 - 0.06 + bob;
  rig.bones.upperTorso.rotation.set(leanFwd, cos(cyc) * 0.08, 0);
  rig.bones.head.rotation.set(swapBouncePitch(rig, t), 0.04 * sin(t * 2.2), 0);
  rig.bones.upperArmL.rotation.set(swR * 0.72, 0, -0.14);
  rig.bones.lowerArmL.rotation.set(-0.34 - 0.14 * sR, 0, 0);
  rig.bones.upperArmR.rotation.set(swL * 0.72, 0, 0.14);
  rig.bones.lowerArmR.rotation.set(-0.34 - 0.14 * sL, 0, 0);
  rig.applyHairSpring([
    { pitch: 0.18 + 0.06 * sin(cyc * 2), yaw: cos(cyc) * 0.07, roll: 0 },
    { pitch: 0.28 + 0.08 * sin(cyc * 2 - 0.6), yaw: cos(cyc) * 0.11, roll: 0 },
    { pitch: 0.36 + 0.10 * sin(cyc * 2 - 1.2), yaw: cos(cyc) * 0.15, roll: 0 },
  ]);
  const fwd = V(sin(yaw), 0, cos(yaw)), right = V(cos(yaw), 0, -sin(yaw));
  const fL = V(x, floorY + sL * 0.34, z).addScaledVector(right, -0.44).addScaledVector(fwd, swL);
  const fR = V(x, floorY + sR * 0.34, z).addScaledVector(right, 0.44).addScaledVector(fwd, swR);
  rig.groundPelvisToFeet(fL, fR, floorY);
  rig.solveLegIK('L', fL, { floorY, footYaw: yaw, footPitch: -sL * 0.22 });
  rig.solveLegIK('R', fR, { floorY, footYaw: yaw, footPitch: -sR * 0.22 });
}

function applyAlivePose(rig, t, x, z, yaw, opts = {}) {
  const floorY = opts.floorY || 0.0;
  const ph = opts.phase || 0;
  const breath = sin(t * 2.5 + ph) * 0.032;
  rig._curT = t;
  rig.resetPose();
  rig.root.position.set(x, floorY, z);
  rig.root.rotation.set(0, yaw, 0);
  rig.bones.lowerTorso.position.y = 2.04 - (opts.crouch || 0.04) + breath;
  rig.bones.upperTorso.rotation.set((opts.lean || 0.04) + 0.024 * sin(t * 2.5 + ph), (opts.twist || 0) + 0.02 * cos(t * 1.4 + ph), opts.bank || 0);
  rig.bones.head.rotation.set(
    (opts.headPitch || 0) + 0.022 * sin(t * 1.8 + ph) + swapBouncePitch(rig, t),
    (opts.headYaw || 0) + 0.026 * cos(t * 1.1 + ph),
    (opts.headRoll || 0) + 0.015 * sin(t * 1.5 + ph),
  );
  rig.bones.upperArmL.rotation.set(...(opts.armL || [0.06, 0, -0.14]));
  rig.bones.lowerArmL.rotation.set(...(opts.elbowL || [-0.26, 0, 0]));
  rig.bones.upperArmR.rotation.set(...(opts.armR || [0.06, 0, 0.14]));
  rig.bones.lowerArmR.rotation.set(...(opts.elbowR || [-0.26, 0, 0]));
  const w = opts.wind !== undefined ? opts.wind : 0.22;
  rig.applyHairSpring([
    { pitch: w + 0.06 * sin(t * 3.4 + ph), yaw: 0.08 * sin(t * 2.1 + ph), roll: 0 },
    { pitch: w * 1.45 + 0.09 * sin(t * 3.4 - 0.7 + ph), yaw: 0.12 * sin(t * 2.1 - 0.5 + ph), roll: 0 },
    { pitch: w * 1.9 + 0.12 * sin(t * 3.4 - 1.4 + ph), yaw: 0.16 * sin(t * 2.1 - 1.0 + ph), roll: 0 },
  ]);
  plantStanding(rig, x, z, yaw, floorY, opts.stride || 0.48);
}

export async function createPart3Scene({ loadGLB, loadTex, shots = [] }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x16243a);
  const camera = new THREE.PerspectiveCamera(54, 1080 / 1920, 0.12, 180);

  const hemiLight = new THREE.HemisphereLight(0xc8dcf8, 0x2a2430, 0.90);
  const keyLight = new THREE.DirectionalLight(0xffdcb8, 2.25);
  keyLight.position.set(14, 24, 14);
  const rimLight = new THREE.DirectionalLight(0x62d2ff, 1.80);
  rimLight.position.set(-14, 16, -14);
  const warmPoint = new THREE.PointLight(0xff7828, 1.8, 34);
  const coldPoint = new THREE.PointLight(0x22d3ee, 1.4, 30);
  const accentPoint = new THREE.PointLight(0xffd24a, 0.0, 26);
  scene.add(hemiLight, keyLight, rimLight, warmPoint, coldPoint, accentPoint);

  const gradePass = { uniforms: { uBlackFade: { value: 0 }, uImpactFlash: { value: 0 } } };
  const windUniforms = { uWindStrength: { value: 0.35 } };

  const tex = {
    cRankBoard: loadTex('textures/decals/c_rank_board.png'),
    redGateOverride: loadTex('textures/decals/red_gate_override.png'),
  };

  const PROPS = {
    game_capsule: await loadGLB('game_capsule'),
    heavy_pack: await loadGLB('heavy_pack'),
    monster_core: await loadGLB('monster_core'),
    goblin_cleaver: await loadGLB('goblin_cleaver'),
    goblin_crown_loose: await loadGLB('goblin_crown_loose'),
    tower_shield: await loadGLB('tower_shield'),
    broken_sword_hilt: await loadGLB('broken_sword_hilt'),
    broken_sword_tip: await loadGLB('broken_sword_tip'),
    hunter_sword: await loadGLB('hunter_sword'),
    ranger_bow: await loadGLB('ranger_bow'),
    rogue_dagger: await loadGLB('rogue_dagger'),
  };

  const { SETS, REFS } = buildAllEp3Sets(scene, { PROPS, tex });

  // Full Upgraded PBR + UGC-Hair + Dual-Layer Face R15 Cast!
  const gary = createR15Rig(await loadGLB('gary_earth_v3_r15'), 'GaryEarth');
  const briggs = createR15Rig(await loadGLB('briggs_v3_r15'), 'Briggs');
  const tank = createR15Rig(await loadGLB('tank_v3_r15'), 'HunterTank');
  const archer = createR15Rig(await loadGLB('archer_v3_r15'), 'HunterArcher');
  const rogue = createR15Rig(await loadGLB('rogue_v3_r15'), 'HunterRogue');
  const boss = createR15Rig(await loadGLB('goblin_king_v3_r15'), 'GoblinKing');
  boss.root.scale.setScalar(2.02); // Colossal ~12.24m boss!

  // Find swappable nodes on Briggs & Goblin King
  const findChild = (root, name) => { let f = null; root.traverse((o) => { if (!f && o.name === name) f = o; }); return f; };
  const briggsPIntact = findChild(briggs.root, 'Briggs_Pauldron_Intact_R');
  const briggsPDented = findChild(briggs.root, 'Briggs_Pauldron_Dented_R');
  const bossCrownPivot = findChild(boss.root, 'GoblinKing_CrownPivot');
  const bossChestCore = findChild(boss.root, 'GoblinKing_ChestCore');

  // Split Tower Shield halves
  const shieldHalfL = findChild(PROPS.tower_shield, 'ShieldHalf_L');
  const shieldHalfR = findChild(PROPS.tower_shield, 'ShieldHalf_R');

  const CHARS = { gary, briggs, tank, archer, rogue, boss };
  for (const r of Object.values(CHARS)) { r.root.visible = false; scene.add(r.root); }

  // Mount weapons & standalone animated props
  briggs.attachWeapon('R', PROPS.hunter_sword);
  tank.attachWeapon('L', PROPS.tower_shield);
  archer.attachWeapon('L', PROPS.ranger_bow);
  rogue.attachWeapon('R', PROPS.rogue_dagger);
  boss.attachWeapon('R', PROPS.goblin_cleaver);

  const looseCrown = PROPS.goblin_crown_loose;
  const looseCore = PROPS.monster_core;
  const brokenTip = PROPS.broken_sword_tip;
  const brokenHilt = PROPS.broken_sword_hilt;
  const heavyPack = PROPS.heavy_pack;
  for (const p of [looseCrown, looseCore, brokenTip, brokenHilt, heavyPack]) {
    p.visible = false;
    scene.add(p);
  }

  // Golden Qi Palm Flame VFX
  const mFlame = new THREE.MeshStandardMaterial({
    color: 0xffd244, emissive: 0xffaa22, emissiveIntensity: 4.2, transparent: true, opacity: 0.92, name: 'PalmQiFlameMat',
  });
  mFlame.userData.shader = 'flame';
  const palmFlame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 10), mFlame);
  palmFlame.name = 'PalmQiFlame';
  palmFlame.visible = false;
  scene.add(palmFlame);

  const mSpark = new THREE.MeshStandardMaterial({
    color: 0xfff0a6, emissive: 0xffcc38, emissiveIntensity: 4.6, transparent: true, opacity: 0.95, name: 'SteelSparkMat',
  });
  mSpark.userData.shader = 'flat';
  const clashSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), mSpark);
  clashSpark.name = 'SteelClashSpark';
  clashSpark.visible = false;
  scene.add(clashSpark);

  const fightFX = createEp3FightFX(scene);

  function setActiveSet(idx) {
    for (const [k, s] of Object.entries(SETS)) s.visible = Number(k) === idx;
  }

  function setMood({ bg, hemi, hemiI, key, keyI, keyPos, rim, rimI, warm, warmI, warmPos, cold, coldI, coldPos }) {
    scene.background.setHex(bg);
    hemiLight.color.setHex(hemi); hemiLight.intensity = hemiI;
    keyLight.color.setHex(key); keyLight.intensity = keyI;
    if (keyPos) keyLight.position.set(...keyPos);
    rimLight.color.setHex(rim); rimLight.intensity = rimI;
    warmPoint.color.setHex(warm || 0xff7828); warmPoint.intensity = warmI || 0;
    if (warmPos) warmPoint.position.set(...warmPos);
    coldPoint.color.setHex(cold || 0x22d3ee); coldPoint.intensity = coldI || 0;
    if (coldPos) coldPoint.position.set(...coldPos);
  }

  function setCam(ex, ey, ez, tx, ty, tz, fov = 54, roll = 0) {
    camera.position.set(ex, ey, ez);
    camera.lookAt(tx, ty, tz);
    camera.rotateZ(roll);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  function getShot(t) {
    for (let i = shots.length - 1; i >= 0; i--) {
      if (t >= shots[i].start - 1e-6) {
        const sh = shots[i];
        return { id: sh.id, p: seg(t, sh.start, sh.end), start: sh.start, end: sh.end };
      }
    }
    return { id: '01A', p: 0, start: 0, end: 1.5 };
  }

  // Smooth black dip bridge across major location/time jumps (eliminates jarring Part 2 27s jump!)
  function dipFade(t, boundary, halfW = 0.24) {
    const d = abs(t - boundary);
    if (d < halfW) gradePass.uniforms.uBlackFade.value = max(gradePass.uniforms.uBlackFade.value, 1 - smooth(d / halfW));
  }

  // Master stateless 60fps evaluator
  function applyTimeline(t, f = Math.round(t * 60)) {
    for (const r of Object.values(CHARS)) r.root.visible = false;
    for (const w of [PROPS.hunter_sword, PROPS.tower_shield, PROPS.ranger_bow, PROPS.rogue_dagger, PROPS.goblin_cleaver]) w.visible = false;
    for (const p of [looseCrown, looseCore, brokenTip, brokenHilt, heavyPack, palmFlame, clashSpark]) p.visible = false;
    fightFX.root.visible = false;
    REFS.s1RedSign.visible = false;
    REFS.s1CRankSign.visible = true;
    REFS.aptWindowMat.emissiveIntensity = 0;
    accentPoint.intensity = 0;
    gradePass.uniforms.uBlackFade.value = 0;
    gradePass.uniforms.uImpactFlash.value = 0;
    REFS.magmaCracks.forEach((c) => { c.material.opacity = 0; });
    if (briggsPIntact && briggsPDented) {
      const dented = t >= 103.0;
      briggsPIntact.visible = !dented;
      briggsPDented.visible = dented;
    }
    if (bossCrownPivot) bossCrownPivot.visible = t < 151.12;
    if (bossChestCore) bossChestCore.visible = t < 158.05;
    if (shieldHalfL && shieldHalfR) {
      shieldHalfL.position.set(0, 0, 0); shieldHalfL.rotation.set(0, 0, 0);
      shieldHalfR.position.set(0, 0, 0); shieldHalfR.rotation.set(0, 0, 0);
    }
    REFS.brazierFlames.forEach((fl, i) => {
      fl.scale.set(0.92 + 0.08 * cos(t * 11 + i), 0.90 + 0.16 * sin(t * 14 + i), 0.92 + 0.08 * sin(t * 13 + i));
    });

    const S = getShot(t);
    const { id, p } = S;

    // Gentle transition dips at major location switches (eliminates abrupt cuts!)
    dipFade(t, 21.0, 0.25);   // Gate Plaza -> Obsidian Colosseum
    dipFade(t, 120.0, 0.30);  // Colosseum -> Quiet 11:47 Apartment
    dipFade(t, 134.8, 0.18);  // Apartment -> Night Alley Dash Bridge
    dipFade(t, 137.0, 0.16);  // Night Alley -> Colosseum Rescue!

    // =======================================================================
    // ACT I (0..36s): C-Rank Trap -> Crimson Red Gate -> 12m Goblin King!
    // =======================================================================
    if (t < 21.0) {
      setActiveSet(1);
      const isRed = t >= 10.0;
      REFS.s1GateDiscMat.color.setHex(isRed ? 0xff1626 : 0x22a8ff);
      REFS.s1GateDiscMat.emissive.setHex(isRed ? 0xff1626 : 0x22a8ff);
      REFS.s1GateRingMat.color.setHex(isRed ? 0xff4254 : 0x38bdf8);
      REFS.s1GateRingMat.emissive.setHex(isRed ? 0xff1e30 : 0x22a8ff);
      REFS.s1CRankSign.visible = !isRed;
      REFS.s1RedSign.visible = t >= 14.6;
      setMood({
        bg: isRed ? 0x280c14 : 0x1a2c4a,
        hemi: isRed ? 0xff7c8c : 0xaad4ff, hemiI: 0.92,
        key: isRed ? 0xff5a68 : 0xdbeafe, keyI: 2.2, keyPos: [10, 18, 12],
        rim: isRed ? 0xff1e2e : 0x38bdf8, rimI: 2.0,
        cold: isRed ? 0xff2236 : 0x22a8ff, coldI: 2.8, coldPos: [0, 4.5, -5.5],
      });

      briggs.root.visible = tank.root.visible = archer.root.visible = rogue.root.visible = true;
      PROPS.hunter_sword.visible = PROPS.tower_shield.visible = PROPS.ranger_bow.visible = PROPS.rogue_dagger.visible = true;

      if (!isRed) {
        setDualFace(briggs, blinkEye(t, 'eyes_briggs_half_lid', 'eyes_briggs_blink', 3.0), talkMouth(t, 'mouth_smirk', 'mouth_mid_open', 'mouth_grin_open', 8.5));
        setDualFace(tank, blinkEye(t, 'eyes_tank_open', 'eyes_tank_blink', 3.6, 0.8), 'mouth_smirk');
        setDualFace(archer, blinkEye(t, 'eyes_archer_open', 'eyes_archer_blink', 3.3, 1.4), 'mouth_neutral');
        setDualFace(rogue, blinkEye(t, 'eyes_rogue_narrow', 'eyes_rogue_blink', 3.1, 2.0), 'mouth_smirk');
        const wu = seg(t, 0, 9.2);
        const cz = 5.4 - wu * 7.2;
        applyWalk(briggs, t, 0, cz, PI, 2.2, 0, 0.06);
        applyWalk(tank, t + 0.3, -2.5, cz + 1.2, PI, 2.1, 0, 0.06);
        applyWalk(archer, t + 0.7, 2.5, cz + 1.4, PI, 2.2, 0, 0.05);
        applyWalk(rogue, t + 1.1, 0.2, cz + 3.0, PI, 2.4, 0, 0.08);
        // Always frame squad from FRONT / 3/4-FRONT so faces & blue portal read cleanly (zero back-of-head!)
        if (id.startsWith('01A')) setCam(5.4 - 0.8 * p, 4.9, cz - 5.8, -0.3, 4.4, cz + 0.6, 56);
        else if (id.startsWith('01B_1')) setCam(-1.4, 4.5, cz - 4.0, 0, 4.4, cz, 44);
        else if (id.startsWith('01B_2')) setCam(1.9 - 0.5 * p, 4.6, cz - 3.6, 0, 4.5, cz - 1.2, 46);
        else setCam(-3.8 + 0.6 * p, 4.8, cz - 4.8, 0.2, 4.4, cz + 0.4, 52);
      } else {
        setDualFace(briggs, 'eyes_briggs_shock', talkMouth(t, 'mouth_gasp_terror', 'mouth_o_small', 'mouth_wide_shout', 9.0), 'fx_sweat');
        setDualFace(tank, 'eyes_tank_shock', 'mouth_gasp_terror', 'fx_sweat');
        setDualFace(archer, 'eyes_archer_terror', 'mouth_gasp_terror', 'fx_terror_shadow');
        setDualFace(rogue, 'eyes_rogue_shock', 'mouth_o_small', 'fx_sweat');
        applyAlivePose(briggs, t, -0.2, -1.6, PI, { crouch: 0.16, armR: [-0.85, 0.2, 0.2], wind: 0.55 });
        applyAlivePose(tank, t, -2.8, -0.6, PI + 0.2, { armL: [-0.8, 0, -0.25], wind: 0.55 });
        applyAlivePose(archer, t, 2.8, -0.4, PI - 0.2, { wind: 0.55 });
        applyAlivePose(rogue, t, 0.4, 0.8, PI, { wind: 0.55 });
        const redShake = t >= 14.6 ? 0.12 * sin(t * 72) * pulse(t, 14.8, 0.35) : 0;
        // Straight front-on framing looking +Z: all 4 shocked faces + Red Gate Override warning cleanly floating ABOVE!
        if (t >= 14.6) setCam(0.2 + redShake, 5.2, -5.8, 0.0, 5.4, 0.4, 62);
        else setCam(-5.8 + 0.8 * p, 5.0, -5.6, 0.0, 4.4, -0.4, 62);
      }

    // =======================================================================
    // ACT II (21..120s): 12m GOBLIN KING -> SHIELD BREAK -> SOLO BARRAGE -> DENT!
    // =======================================================================
    } else if (t < 120.0) {
      setActiveSet(2);
      REFS.s1GateDiscMat.color.setHex(0xff1626); REFS.s1GateDiscMat.emissive.setHex(0xff1626);
      REFS.s1GateRingMat.color.setHex(0xff3848);
      setMood({
        bg: 0x1c1218, hemi: 0x8a5e6c, hemiI: 0.85,
        key: 0xffa668, keyI: 2.35, keyPos: [-12, 22, 16],
        rim: 0xff4228, rimI: 2.05,
        warm: 0xff621e, warmI: 3.2, warmPos: [0, 5.0, -7.0],
      });
      const crackAmt = seg(t, 52.8, 54.5);
      REFS.magmaCracks.forEach((c) => { c.material.opacity = crackAmt * 0.92; });

      boss.root.visible = true;
      PROPS.goblin_cleaver.visible = true;

      if (t < 36.0) {
        // Sc 03: Sweeping 3D Aerial Drone Reveal of Colossal 12m Goblin King!
        const roarU = pulse(t, 30.2, 1.4);
        setDualFace(boss, 'eyes_goblin_fierce', roarU > 0.35 ? 'mouth_fang_roar' : 'mouth_fang_snarl');
        applyAlivePose(boss, t, 0, -6.5, 0, {
          lean: -0.14 * roarU, armR: [-0.85 - 0.9 * roarU, 0, 0.38], armL: [-0.45 - 0.6 * roarU, 0, -0.38], wind: 0.45,
        });
        REFS.magmaCracks.forEach((c) => { c.material.opacity = seg(t, 21.5, 25.0) * 0.55; });
        const droneU = seg(t, 21.0, 35.8);
        // Stay strictly INSIDE the 22.0u pillar ring on the clear -X flank — unobstructed 12m Goblin King reveal!
        setCam(-11.4 * cos(droneU * 1.15 - 0.25), 11.8 - 5.2 * droneU, 10.6 * sin(droneU * 1.15 + 0.75) - 0.8, 0, 5.8 + 1.2 * droneU, -6.5, 58 - 6 * droneU);
      } else if (t < 60.0) {
        // Sc 04-05: Squad charge + Cleaver smash cracks Tank's Tower Shield in HALF!
        briggs.root.visible = tank.root.visible = archer.root.visible = rogue.root.visible = true;
        PROPS.hunter_sword.visible = PROPS.tower_shield.visible = PROPS.ranger_bow.visible = PROPS.rogue_dagger.visible = true;
        const slamU = seg(t, 51.0, 53.0);
        const splitU = seg(t, 53.0, 56.5);
        setDualFace(boss, 'eyes_goblin_fierce', slamU > 0.2 ? 'mouth_fang_roar' : 'mouth_fang_snarl');
        setDualFace(briggs, 'eyes_briggs_fierce', talkMouth(t, 'mouth_grit_teeth', 'mouth_wide_shout', 'mouth_wide_shout', 11.0));
        setDualFace(tank, splitU > 0.02 ? 'eyes_tank_terror' : 'eyes_tank_fierce', splitU > 0.02 ? 'mouth_gasp_terror' : 'mouth_grit_teeth', splitU > 0.02 ? 'fx_sweat' : 'fx_none');
        setDualFace(archer, 'eyes_archer_fierce', 'mouth_neutral');
        setDualFace(rogue, 'eyes_rogue_narrow', 'mouth_smirk');

        if (shieldHalfL && shieldHalfR && splitU > 0.01) {
          shieldHalfL.position.set(-1.1 * splitU, 0.3 * splitU, 0.2 * splitU); shieldHalfL.rotation.z = 0.65 * splitU;
          shieldHalfR.position.set(1.1 * splitU, -0.2 * splitU, 0.2 * splitU); shieldHalfR.rotation.z = -0.65 * splitU;
        }
        applyAlivePose(boss, t, 0, -5.2, 0, {
          lean: 0.34 * slamU, armR: [-2.4 + 1.95 * slamU, 0, 0.24], armL: [-0.45, 0, -0.25], wind: 0.6,
        });
        applyAlivePose(tank, t, -2.0 - 2.6 * splitU, 1.4 + 4.8 * splitU, PI, { floorY: 1.8 * sin(splitU * PI), lean: -0.6 * splitU, wind: 0.55 });
        applyAlivePose(briggs, t, 1.8, 1.8 - 1.2 * seg(t, 42, 46), PI, { armR: [-1.4, 0, 0.25], crouch: 0.22, wind: 0.55 });
        applyAlivePose(archer, t, 4.6, 5.2, PI - 0.35, { armL: [-1.4, 0, -0.2], wind: 0.4 });
        applyAlivePose(rogue, t, -3.6, 4.4, PI + 0.35, { crouch: 0.28, wind: 0.55 });
        if (t >= 52.95 && t < 53.5) {
          clashSpark.visible = true; clashSpark.position.set(-1.2, 2.2, 0.8); clashSpark.scale.setScalar(2.4 * (1 - (t - 52.95) / 0.55));
        }
        if (f >= 3180 && f <= 3183) gradePass.uniforms.uImpactFlash.value = f < 3182 ? 1.0 : 2.0;
        const j = 0.22 * pulse(t, 53.02, 0.14) * sin(t * 78);
        // Wide cross-court 9:16 framing (dist ~13.2u, fov=62°) fits BOTH Goblin King & splitting shield squad!
        setCam(-13.2 + 1.2 * p + j, 5.6 + 0.4 * p, 0.8 - 1.0 * p, -0.2, 4.2, -1.2, 62);
      } else if (t < 84.0) {
        // Sc 06-07: Briggs 10-slash flurry + backhand swat + squad panics & flees!
        briggs.root.visible = true; PROPS.hunter_sword.visible = true;
        const flee = t >= 73.0;
        if (flee) {
          const fu = seg(t, 74.0, 83.2);
          archer.root.visible = rogue.root.visible = true;
          setDualFace(archer, 'eyes_archer_terror', 'mouth_wide_shout', 'fx_terror_shadow');
          setDualFace(rogue, 'eyes_rogue_shock', 'mouth_gasp_terror', 'fx_sweat');
          applyWalk(archer, t, 2.4, 4.2 + fu * 13.5, 0, 4.2, 0, 0.22);
          applyWalk(rogue, t + 0.3, -2.2, 4.8 + fu * 13.0, 0, 4.4, 0, 0.22);
        }
        const cyc = (t - 60.0) * 10.5;
        setDualFace(briggs, 'eyes_briggs_fierce', talkMouth(t, 'mouth_grit_teeth', 'mouth_wide_shout', 'mouth_wide_shout', 12.0), 'fx_sweat');
        setDualFace(boss, 'eyes_goblin_fierce', 'mouth_fang_roar');
        applyAlivePose(briggs, t, 1.4 * sin(cyc * 0.25), 0.2, PI, {
          crouch: 0.24, twist: 0.72 * sin(cyc), armR: [-1.4 + 0.85 * sin(cyc * 1.4), 0.3 * cos(cyc), 0.25], wind: 0.65,
        });
        applyAlivePose(boss, t, 0, -5.2, 0, {
          twist: flee ? 0.65 * sin(seg(t, 73, 74.2) * PI) : 0, armL: flee ? [-1.5, 0, -0.6] : [-0.4, 0, -0.25], wind: 0.55,
        });
        if (sin(cyc * 1.8) > 0.72) {
          clashSpark.visible = true; clashSpark.position.set(1.0 * sin(cyc * 0.25), 3.6, -2.2); clashSpark.scale.setScalar(1.3);
        }
        // Wide cross-court 9:16 side-front framing for Briggs flurry AND fleeing squad!
        setCam(flee ? -8.6 + 1.2 * p : -12.6 + 1.0 * p, 5.0, flee ? 12.8 : -0.4, 0, 4.0, flee ? 5.6 : -2.2, 62);
      } else {
        // Sc 08-10: Solo desperate barrage -> Dent Pauldron + Snap Sword + Pillar Slam + Looming Doom!
        briggs.root.visible = true;
        const crushed = t >= 103.0;
        PROPS.hunter_sword.visible = !crushed;
        brokenHilt.visible = crushed;
        if (crushed && t < 105.6) {
          const tu = (t - 103.0) / 2.6;
          brokenTip.visible = true;
          brokenTip.position.set(1.5 - 4.2 * tu, max(0.15, 3.8 + 4.5 * tu - 9.0 * tu * tu), 1.5 + 3.0 * tu);
          brokenTip.rotation.set(tu * 14, tu * 9, tu * 11);
        }
        const slamU = seg(t, 102.8, 104.2);
        const bx = crushed ? 1.4 + 6.4 * slamU : 0.4;
        const bz = crushed ? 1.4 + 2.4 * slamU : 0.6;
        setDualFace(briggs, crushed ? 'eyes_briggs_strain' : 'eyes_briggs_fierce', crushed ? 'mouth_gasp_terror' : 'mouth_grit_teeth', crushed ? 'fx_bruise_dust' : 'fx_sweat');
        setDualFace(boss, 'eyes_goblin_fierce', t >= 115.0 ? 'mouth_fang_roar' : 'mouth_fang_snarl');
        applyAlivePose(briggs, t, bx, bz, PI, {
          crouch: crushed ? 0.52 : 0.22,
          lean: crushed ? -0.34 : 0.16 * sin(t * 9),
          armR: [-1.25 * (1 - slamU) - 0.35, 0, 0.22],
          wind: 0.6,
        });
        if (crushed) {
          brokenHilt.position.set(bx - 0.5, 1.35, bz - 0.7);
          brokenHilt.rotation.set(1.2, 0.4, 0.2);
        }
        applyAlivePose(boss, t, 0, -5.0 + seg(t, 110, 118) * 3.8, 0, {
          armR: [-0.6 - 2.0 * seg(t, 115, 119.5), 0, 0.25], lean: -0.22 * seg(t, 115, 119.5), wind: 0.6,
        });
        if (f >= 6180 && f <= 6183) gradePass.uniforms.uImpactFlash.value = f < 6182 ? 1.0 : 2.0;
        const j = 0.22 * pulse(t, 103.05, 0.14) * sin(t * 76);
        // Unobstructed front-side shots showing Briggs's dented pauldron + broken blade & towering Goblin King doom!
        if (t >= 115.0) setCam(-5.8 + 0.8 * p, 3.2, 1.8, 1.8, 6.4, -1.8, 62);
        else if (crushed) setCam(bx - 4.4 + j, 3.8, bz - 4.6, bx, 3.1, bz, 50);
        else setCam(-7.6 + 1.0 * p, 4.4, -0.4, 0.4, 3.8, -1.2, 54);
      }

    // =======================================================================
    // ACT III (120..137s): 11:47 QUIET CAPSULE -> ALLEY DASH BRIDGE!
    // =======================================================================
    } else if (t < 134.8) {
      setActiveSet(3);
      const siren = seg(t, 130.8, 132.0) * (0.5 + 0.5 * sin(t * 11.5));
      REFS.aptWindowMat.emissiveIntensity = 0.2 + 3.4 * siren;
      setMood({
        bg: 0x0a0d16, hemi: 0x2e3b56, hemiI: 0.62,
        key: 0x8cb0e6, keyI: 0.95, keyPos: [-6, 10, 8],
        rim: 0xff2236, rimI: 0.4 + 2.8 * siren,
        warm: 0xffc642, warmI: 2.8, warmPos: [1.0, 4.0, 1.4],
      });
      gary.root.visible = true;
      const eyesOpen = t >= 122.4;
      setDualFace(gary, eyesOpen ? (t >= 125.4 ? 'eyes_gary_gold_open' : 'eyes_gary_open') : 'eyes_gary_blink',
        t >= 131.0 ? 'mouth_neutral' : 'mouth_smirk', t >= 125.4 ? 'fx_qi_gold_flare' : 'fx_none');
      applyAlivePose(gary, t, 0.2, 0.4, 0.14, {
        armR: [-1.18 * seg(t, 124.5, 126.2), -0.18, 0.24], elbowR: [-0.52, 0, 0],
        headYaw: -0.62 * seg(t, 131.0, 132.2), wind: 0.14,
      });
      if (t >= 125.2) {
        gary.root.updateMatrixWorld(true);
        palmFlame.visible = true;
        palmFlame.position.copy(gary.bones.handR.getWorldPosition(V())).add(V(0, 0.42, 0.08));
        palmFlame.scale.setScalar(0.72 + 0.14 * sin(t * 12));
      }
      setCam(0.55 - 0.2 * p, 4.45, 7.8 - 0.6 * p, 0.35, 4.4, 0.4, 52);
    } else if (t < 137.0) {
      // Wet-Asphalt Night Alley Cyan Qi Dash Bridge (eliminates abrupt Apartment->Colosseum teleport!)
      setActiveSet(4);
      setMood({
        bg: 0x0b1020, hemi: 0x3b4d74, hemiI: 0.72,
        key: 0x22d3ee, keyI: 2.2, keyPos: [6, 12, 12],
        rim: 0xff1e32, rimI: 2.4,
      });
      gary.root.visible = true;
      setDualFace(gary, 'eyes_gary_gold_fierce', 'mouth_grit_teeth', 'fx_qi_gold_flare');
      const dz = 10.0 - seg(t, 134.8, 136.9) * 20.0;
      applyWalk(gary, t, 0, dz, PI, 5.2, 0, 0.32);
      fightFX.reset();
      fightFX.rush(V(0, 0, dz + 5.0), V(0, 0, dz - 5.0), p);
      setCam(3.2, 3.6, dz - 5.4, 0, 3.2, dz, 60);

    // =======================================================================
    // ACT IV (137..177s): CATCH -> CROWN KICK -> 4-DASH/M1 COMBO -> SUNRISE!
    // =======================================================================
    } else {
      setActiveSet(2);
      const isDawn = t >= 166.0;
      setMood({
        bg: isDawn ? 0xf2bc7a : 0x1c1218,
        hemi: isDawn ? 0xffe8c4 : 0x8a5e6c, hemiI: isDawn ? 1.15 : 0.85,
        key: isDawn ? 0xffd482 : 0xffaa68, keyI: isDawn ? 2.65 : 2.30, keyPos: [14, 20, 14],
        rim: isDawn ? 0xffe8a8 : 0x22d3ee, rimI: isDawn ? 1.85 : 2.1,
        warm: isDawn ? 0xffc852 : 0xff621e, warmI: isDawn ? 2.2 : 3.0, warmPos: [0, 5.0, -5.0],
      });
      REFS.s1GateDiscMat.color.setHex(isDawn ? 0xffd86e : 0xff1626);
      REFS.s1GateDiscMat.emissive.setHex(isDawn ? 0xffc84a : 0xff1626);
      REFS.magmaCracks.forEach((c) => { c.material.opacity = isDawn ? 0.15 : 0.85; });

      gary.root.visible = true;
      if (t < 154.0) {
        // Sc 13-14: Falling cleaver -> SILENCE #1 -> Barehanded Catch -> Vault -> Crown Kick!
        boss.root.visible = true; PROPS.goblin_cleaver.visible = true;
        briggs.root.visible = t < 145.0;
        const caught = t >= 141.0;
        const crownFly = max(0, t - 151.12);
        if (crownFly > 0) {
          looseCrown.visible = true;
          looseCrown.position.set(crownFly * 5.8, max(0.61, 10.6 + crownFly * 2.5 - 6.8 * crownFly * crownFly), -4.2 + crownFly * 3.2);
          looseCrown.rotation.set(crownFly * 11, crownFly * 8, crownFly * 12);
        }
        setDualFace(gary, caught ? 'eyes_gary_gold_fierce' : 'eyes_gary_gold_open', caught ? 'mouth_grit_teeth' : 'mouth_neutral', 'fx_qi_gold_flare');
        setDualFace(boss, crownFly > 0 ? 'eyes_goblin_shock' : 'eyes_goblin_fierce', 'mouth_fang_roar');
        const gy = t < 145.0 ? 0.0 : 9.4 * sin(seg(t, 145.0, 152.8) * PI);
        applyAlivePose(gary, t, 0, caught ? 1.8 : 4.2, PI, {
          floorY: gy, armL: caught ? [-2.2, 0.15, -0.1] : [0.2, 0, -0.2], armR: caught ? [-2.2, -0.15, 0.1] : [0.2, 0, 0.2],
          crouch: caught && gy < 0.1 ? 0.16 : 0.08, wind: 0.72,
        });
        applyAlivePose(boss, t, 0, -4.4, 0, {
          armR: [-2.6 + 1.38 * seg(t, 137.0, 140.98), 0, 0.20],
          lean: crownFly > 0 ? -0.35 * min(1, crownFly) : 0.20 * seg(t, 137.0, 141.0),
          wind: 0.55,
        });
        if (briggs.root.visible) {
          setDualFace(briggs, caught ? 'eyes_briggs_shock' : 'eyes_briggs_strain', caught ? 'mouth_gasp_terror' : 'mouth_grit_teeth', 'fx_bruise_dust');
          applyAlivePose(briggs, t, 2.2, 4.4, PI, { crouch: 0.55, lean: -0.38 });
        }
        if (f >= 8460 && f <= 8463) gradePass.uniforms.uImpactFlash.value = f < 8462 ? 1.0 : 2.0; // Catch #1!
        // Wide 9:16 battle framing (dist ~13.6u, fov=62°): full Gary AND full 12m Goblin King + crown kick inside frame!
        if (t >= 149.86) setCam(-12.8 + 1.0 * p, 5.2 + gy * 0.35, -0.4, 0.0, 6.4 + gy * 0.35, -2.0, 62);
        else setCam(-13.8 + 0.8 * p, 5.4 + gy * 0.40, 0.2, 0.0, 4.8 + gy * 0.40, -1.6, 62);
      } else if (t < 157.4) {
        // Sc 15A: Authored continuous 60fps 4-Dash + 4-Hit M1 Combo! (Wide unobstructed -X flank!)
        boss.root.visible = true; PROPS.goblin_cleaver.visible = true;
        applyDashAndM1Combo(t - 154.0, { gary, boss, fx: fightFX, setDualFace, gradePass, f });
        setCam(-14.2 + 1.0 * p, 5.2, 1.4 - 1.0 * p, 0, 4.4, -1.2, 62);
      } else if (t < 166.0) {
        // Sc 15B-15E: Coil SILENCE #2 -> One-Strike Qi Palm Core Detonation -> Golden Core Roll!
        boss.root.visible = true; PROPS.goblin_cleaver.visible = true;
        const hit = t >= 158.0;
        const dt = max(0, t - 158.0);
        setDualFace(gary, hit ? 'eyes_gary_gold_fierce' : 'eyes_gary_gold_open', hit ? 'mouth_wide_shout' : 'mouth_grit_teeth', 'fx_qi_gold_flare');
        setDualFace(boss, hit ? 'eyes_goblin_strain' : 'eyes_goblin_shock', 'mouth_fang_roar');
        applyAlivePose(gary, t, 0, 1.8 - 1.1 * seg(t, 157.95, 158.15), PI, {
          crouch: hit ? 0.24 : 0.34, armR: [-1.52 * seg(t, 157.95, 158.15), 0, 0.14], wind: 0.72,
        });
        applyAlivePose(boss, t, 0, -4.4 - dt * 1.4, 0, {
          lean: -1.45 * smooth(dt / 1.4), floorY: 0, wind: 0.55,
        });
        if (hit) {
          palmFlame.visible = dt < 1.2;
          palmFlame.position.set(0, 3.8, -0.8);
          palmFlame.scale.setScalar(1.8 + 0.6 * sin(dt * 18));
          looseCore.visible = true;
          const cu = seg(dt, 0.0, 2.2);
          looseCore.position.set(0.45 * sin(cu * 4), max(0.35, 6.2 * (1 - cu) + 0.35 * cu), -2.4 + cu * 5.2);
          looseCore.rotation.set(dt * 5, dt * 7, 0);
        }
        if (f >= 9480 && f <= 9483) gradePass.uniforms.uImpactFlash.value = f < 9482 ? 1.0 : 2.0; // Final hit #2!
        // Wide dramatic anime clash profile fitting Gary + Qi blast + falling boss + rolling golden core!
        setCam(hit ? -13.6 + 0.8 * p : -12.6, hit ? 4.8 : 4.6, hit ? 0.8 : 0.4, 0, hit ? 4.2 : 4.2, hit ? -1.4 : -1.2, 62);
      } else {
        // Sc 16: Golden Sunrise Payback — "Carry my bags, Briggs, and try not to die." + living hold!
        briggs.root.visible = true;
        looseCore.visible = true;
        heavyPack.visible = true;
        looseCore.position.set(-0.2, 0.36, 2.4);
        heavyPack.position.set(1.55, 0.90, 2.35);
        heavyPack.rotation.set(0.10, -0.45, 0);

        setDualFace(gary, blinkEye(t, 'eyes_gary_gold_half_lid', 'eyes_gary_gold_blink', 3.1),
          t >= 172.0 && t < 175.4 ? talkMouth(t, 'mouth_smirk', 'mouth_mid_open', 'mouth_smirk', 8.0) : 'mouth_smirk',
          'fx_qi_gold_flare');
        setDualFace(briggs, blinkEye(t, 'eyes_briggs_shock', 'eyes_briggs_blink', 3.6, 0.8), 'mouth_o_small', 'fx_bruise_dust');

        applyAlivePose(gary, t, -1.35, 0.4, 0.16, { headPitch: 0.14, armL: [-0.22, 0, -0.22], wind: 0.28 });
        applyAlivePose(briggs, t, 2.15, 3.0, PI + 0.42, { crouch: 0.56, lean: -0.28, headPitch: -0.24, wind: 0.24 });
        if (id.startsWith('16C')) setCam(-1.5 + 0.3 * p, 4.4, 6.4 - 0.5 * p, -1.2, 4.3, 0.4, 46);
        else setCam(-3.2 + 0.5 * p, 4.3, 10.6 - 0.6 * p, 0.2, 3.1, 1.8, 58);
      }
    }
  }

  return {
    scene, camera, CHARS, PROPS, SETS, REFS,
    palmFlame, clashSpark, fightFX, looseCrown, looseCore, brokenTip, brokenHilt, heavyPack,
    hemiLight, keyLight, rimLight, warmPoint, coldPoint, accentPoint,
    gradePass, windUniforms, applyTimeline,
  };
}
