// ============================================================================
// Episode 4: The Shattered Crystal — Unified 60 FPS Cinema Choreography Engine
// ============================================================================
// 100% Timing.json-driven (locks frame-exact to measured Edge TTS audio + all 3
// hard silence drops: `crystal`, `counter`, `capsule`!).
// Enforces EVERY lesson from Ep 3 v3:
//   - Strict Front / 90° Open-Flank Camera Discipline (ZERO behind-back shots!)
//   - Minimum human-camera distance >= 2.25m on every frame
//   - Permanent `1.000` Halberd scale lock & permanent Ep 3 Dented Pauldron on Briggs
//   - Exact 2-bone R15 Leg/Arm IK, world-up-locked prop orientation, ballistic bounce
//   - Real 3-state Awakening Crystal swap (`Intact` -> `Cracking` -> `MountHua_CoreSeal`)
// ============================================================================
import * as T from 'three';
import {
  V3, clamp, lerp, invLerp, smooth,
  easeInCubic, easeInQuart, easeOutCubic, easeOutBack,
  applyHitstop, ballisticBounce, alignAxisToDir,
  solveR15ArmIK, poseR15Stride, poseR15Stance, poseR15Kneel,
  poseR15VaultFlip, poseR15SkidFall, animateKaelCape,
  keepCameraClearOfPillars,
} from './combat_physics.mjs';
import { DAIS_CENTER, COUNTER_TOP, BALCONY_DECK_Y } from './sets_ep4.mjs';

const _wp = new T.Vector3();
const _wp2 = new T.Vector3();
const _dir = new T.Vector3();

function attachToHand(prop, rig, side, posOff = [0, 0, 0], rotEuler = [0, 0, 0]) {
  const mnt = side === 'L' ? rig.bones.weaponMountL : rig.bones.weaponMountR;
  if (prop.parent !== mnt) mnt.add(prop);
  prop.visible = true;
  prop.position.set(posOff[0], posOff[1], posOff[2]);
  prop.rotation.set(rotEuler[0], rotEuler[1], rotEuler[2]);
  prop.scale.set(1, 1, 1);
}

function attachToBack(prop, rig, posOff = [0, 0.30, -0.78], rotEuler = [0, 0, 0]) {
  const ut = rig.bones.upperTorso;
  if (prop.parent !== ut) ut.add(prop);
  prop.visible = true;
  prop.position.set(posOff[0], posOff[1], posOff[2]);
  prop.rotation.set(rotEuler[0], rotEuler[1], rotEuler[2]);
  prop.scale.set(1, 1, 1);
}

function detachToWorld(prop, scene) {
  if (prop.parent !== scene) scene.add(prop);
  prop.scale.set(1, 1, 1);
}

function setFace(rig, faceKey) {
  rig._curFace = faceKey;
}

function updatePalmQi(vfx, pos, t, scale = 1.0, opacity = 0.90) {
  const pq = vfx.palmQi;
  pq.group.visible = scale > 0.02;
  if (!pq.group.visible) return;
  pq.group.position.copy(pos);
  pq.group.scale.setScalar(scale);
  pq.orb.scale.setScalar(0.92 + 0.16 * Math.sin(t * 16));
  pq.rib1.rotation.y = t * 6.4;
  pq.rib2.rotation.y = -t * 5.2;
  pq.shell.rotation.y = t * 3.8;
  pq.mOrb.opacity = opacity * 0.88;
  pq.mRib1.opacity = opacity * 0.94;
  pq.mRib2.opacity = opacity * 0.90;
  pq.mShell.opacity = opacity * 0.56;
  for (let i = 0; i < pq.orbPetals.length; i++) {
    const a = t * 4.4 + (i / pq.orbPetals.length) * Math.PI * 2;
    const rad = 0.36 + 0.08 * Math.sin(t * 7 + i);
    pq.orbPetals[i].position.set(Math.cos(a) * rad, 0.20 + 0.45 * ((i % 3) / 2), Math.sin(a) * rad);
    pq.orbPetals[i].rotation.set(t * 3 + i, a, t * 2.2);
  }
}

function triggerImpactBurst(vfx, center, dt, primaryHex = 0xffd052, starScale = 1.0) {
  if (dt < 0 || dt > 0.85) return;
  if (dt < 0.18) {
    const u = dt / 0.18;
    const st = vfx.starFlares[0];
    st.mesh.visible = true;
    st.mesh.position.copy(center);
    st.mesh.scale.setScalar((0.35 + easeOutCubic(u) * 1.15) * starScale);
    st.mesh.rotation.set(0, 0, u * 0.65);
    st.mat.color.setHex(primaryHex);
    st.mat.opacity = 0.96 * (1 - u);
  }
  if (dt < 0.65) {
    vfx.sparkMat.color.setHex(primaryHex);
    vfx.sparkMat.opacity = clamp(1 - dt / 0.65);
    for (let i = 0; i < vfx.sparks.length; i++) {
      const sp = vfx.sparks[i];
      sp.visible = true;
      const d = sp.userData.dir;
      const spd = sp.userData.spd;
      const px = center.x + d.x * spd * dt;
      const py = Math.max(0.06, center.y + d.y * spd * dt - 7.5 * dt * dt);
      const pz = center.z + d.z * spd * dt;
      sp.position.set(px, py, pz);
      alignAxisToDir(sp, V3(d.x * spd, d.y * spd - 15 * dt, d.z * spd), V3(0, 1, 0));
    }
  }
}

function updateSwirlingPetals(vfx, center, t, alpha = 0.92, spread = 1.0) {
  vfx.heroPetalMat.opacity = alpha;
  for (let i = 0; i < vfx.heroPetals.length; i++) {
    const p = vfx.heroPetals[i];
    p.visible = alpha > 0.04;
    if (!p.visible) continue;
    const ud = p.userData;
    const a = ud.ang + t * ud.spd * 0.65;
    const rad = ud.rad * spread * (0.85 + 0.25 * Math.sin(t * 2.1 + i));
    const y = Math.max(0.25, center.y + ud.yOff + 0.45 * Math.sin(t * 1.8 + i * 0.7));
    p.position.set(center.x + Math.cos(a) * rad, y, center.z + Math.sin(a) * rad);
    p.rotation.set(t * ud.spin + i, a, t * ud.spin * 0.7);
  }
}

function animateMarbleDebris(debrisList, origin, dt, floorY = 0.14) {
  if (dt < 0 || dt > 1.8) {
    for (const d of debrisList) d.visible = false;
    return;
  }
  for (let i = 0; i < debrisList.length; i++) {
    const m = debrisList[i];
    m.visible = true;
    const ud = m.userData;
    const v0 = V3(Math.cos(ud.ang) * ud.spd, ud.vy, Math.sin(ud.ang) * ud.spd);
    const res = ballisticBounce(origin, v0, dt, floorY, 22.0, 0.38, 0.75);
    m.position.copy(res.pos);
    m.rotation.set(dt * 5.2 + i, dt * 4.4, dt * 3.8);
  }
}

function animateCrystalShards(shards, origin, dt, floorY = 0.12) {
  if (dt < 0) {
    for (const sh of shards) sh.visible = false;
    return;
  }
  const tEff = Math.min(dt, 4.5);
  for (let i = 0; i < shards.length; i++) {
    const sh = shards[i];
    sh.visible = true;
    const ang = (i / shards.length) * Math.PI * 2 + (i % 5) * 0.22;
    const spd = 4.6 + (i % 6) * 1.65;
    const vy = 4.2 + (i % 4) * 2.4;
    const startP = V3(origin.x + Math.cos(ang) * 0.45, origin.y + ((i % 5) - 2) * 0.35, origin.z + Math.sin(ang) * 0.45);
    const res = ballisticBounce(startP, V3(Math.cos(ang) * spd, vy, Math.sin(ang) * spd), tEff, floorY, 22.0, 0.44, 0.65);
    sh.position.copy(res.pos);
    sh.rotation.set(tEff * (res.grounded ? 0.0 : 6.4) + i, ang + tEff * 2.2, i * 0.7);
  }
}

function placeSpectators(spectators, t, mode = 'idle') {
  // Positioned cleanly in outer marble colonnade bays (`X = ±10.2, Z >= 9.2`) — 100% clear of ALL cameras!
  const spots = [
    [-10.0, 15.2,  1.25],
    [ 10.2, 15.2, -1.25],
    [-10.0,  9.6,  1.35],
    [ 10.2,  9.6, -1.35],
  ];
  for (let i = 0; i < spectators.length; i++) {
    const sp = spectators[i];
    const [sx, sz, syaw] = spots[i];
    sp.root.visible = true;
    const b = Math.sin(t * 2.6 + i * 1.2);
    if (mode === 'laugh') {
      poseR15Stance(sp, sx, sz, syaw, { crouch: 0.12, torsoPitch: -0.14 + 0.08 * Math.sin(t * 14 + i), headPitch: -0.22, breath: b });
      sp.bones.upperArmR.rotation.set(-0.75, 0, 0.45);
      sp.bones.lowerArmR.rotation.set(-0.85, 0, 0);
      setFace(sp, 'clerk_laugh');
    } else if (mode === 'shield') {
      poseR15Stance(sp, sx, sz, syaw, { crouch: 0.32, torsoPitch: -0.18, headPitch: 0.14, breath: b });
      sp.bones.upperArmL.rotation.set(-1.55, 0.35, -0.35);
      sp.bones.lowerArmL.rotation.set(-1.25, 0, 0);
      sp.bones.upperArmR.rotation.set(-1.55, -0.35, 0.35);
      sp.bones.lowerArmR.rotation.set(-1.25, 0, 0);
      setFace(sp, 'clerk_shock');
    } else if (mode === 'shock') {
      poseR15Stance(sp, sx, sz, syaw, { crouch: 0.14, torsoPitch: -0.06, headPitch: -0.12, breath: b });
      sp.bones.upperArmL.rotation.set(-0.55, 0, -0.28);
      sp.bones.upperArmR.rotation.set(-0.55, 0, 0.28);
      setFace(sp, 'clerk_shock');
    } else {
      poseR15Stance(sp, sx, sz, syaw, { crouch: 0.06, breath: b });
      setFace(sp, 'clerk_calm');
    }
  }
}

export function evaluateEp4Frame(ctx, t, f, timing) {
  const { scene, camera, sets, setRefs, chars, props, vfx, lights } = ctx;
  const { gary, briggs, vance, kael, chairman, clerk, spectators, tomHolo } = chars;

  // Build exact dynamic time-lookup tables from Timing.json!
  const scMap = {};
  for (const sc of timing.scenes) scMap[sc.scene] = sc;
  const segMap = {};
  for (const sg of timing.script) segMap[sg.id] = sg;
  const scU = (n) => {
    const s = scMap[n];
    return { a: s.start, b: s.end, lt: t - s.start, dur: s.end - s.start, u: clamp((t - s.start) / Math.max(0.01, s.end - s.start)) };
  };
  const segU = (id) => {
    const s = segMap[id];
    return { a: s.start, b: s.end, lt: t - s.start, dur: s.end - s.start, u: clamp((t - s.start) / Math.max(0.01, s.end - s.start)) };
  };
  const dropCrystal = timing.drops.crystal;
  const dropCounter = timing.drops.counter;
  const dropCapsule = timing.drops.capsule;

  // Determine active scene index (1..16)
  let activeScene = 16;
  for (const sc of timing.scenes) {
    if (t >= sc.start && t < sc.end) { activeScene = sc.scene; break; }
  }

  // Global reset per frame
  vfx.resetAll();
  sets[1].visible = activeScene <= 14;
  sets[2].visible = activeScene >= 15;

  for (const r of [gary, briggs, vance, kael, chairman, clerk, tomHolo, ...spectators]) {
    r.root.visible = false;
    r.resetPose();
  }
  for (const k of ['lightning_halberd', 'halberd_shaft_broken', 'halberd_blade_broken', 'broken_sword_hilt', 'monster_core', 'heavy_pack', 'archive_tablet', 'game_capsule']) {
    detachToWorld(props[k], scene);
    props[k].visible = false;
  }
  for (const sh of props.crystalShards) sh.visible = false;
  for (const md of setRefs.marbleDebris) md.visible = false;
  setRefs.e12Panel.mesh.visible = false;
  setRefs.errPanel.mesh.visible = false;
  setRefs.railIntact.visible = activeScene < 10;
  setRefs.railSheared.visible = activeScene >= 10;
  setRefs.plumPetals.visible = activeScene >= 8 && activeScene <= 13;
  setRefs.holoBeam.visible = false;
  setRefs.doorL.rotation.y = 1.24;
  setRefs.doorR.rotation.y = -1.24;

  // Permanent 3-state Awakening Crystal positioning on Dais (`X=0, Y=0.54, Z=-5.5`)!
  props.awakening_crystal.visible = activeScene <= 14;
  props.awakening_crystal.position.set(DAIS_CENTER.x, DAIS_CENTER.y, DAIS_CENTER.z);
  props.awakening_crystal.rotation.set(0, 0, 0);
  const exploded = t >= dropCrystal[1];
  // Pure smooth blue glass during `RANK E / POWER: 12`; Clue #2 golden fracture snaps ONLY on final beat after "twelve."!
  const cracking = (activeScene === 5 && t >= segMap.e4_s05_e12.end - 0.38) || activeScene === 6 || activeScene === 7 || (activeScene === 8 && !exploded);
  if (props.crystalIntact) props.crystalIntact.visible = !cracking && !exploded;
  if (props.crystalCracking) props.crystalCracking.visible = cracking && !exploded;
  if (props.clue1Pulse) {
    // Subtle Clue #1 golden pulse inside intact crystal during Sc 02!
    const pulseOn = activeScene === 2;
    props.clue1Pulse.visible = pulseOn;
    if (pulseOn) {
      const p = 0.85 + 0.25 * Math.sin(t * 7.5);
      props.clue1Pulse.scale.setScalar(p);
    }
  }
  if (props.mountHuaSeal) {
    props.mountHuaSeal.visible = exploded && activeScene <= 14;
    if (props.mountHuaSeal.visible) {
      props.mountHuaSeal.position.set(0, 2.76 + 0.14 * Math.sin(t * 2.8), 0);
      props.mountHuaSeal.rotation.set(0, t * 1.45, 0);
      vfx.sealHalo.mesh.visible = true;
      vfx.sealHalo.mesh.position.set(DAIS_CENTER.x, DAIS_CENTER.y + 2.76 + 0.14 * Math.sin(t * 2.8), DAIS_CENTER.z);
      vfx.sealHalo.mesh.rotation.set(0, t * 0.9, 0);
      vfx.sealHalo.mesh.scale.setScalar(1.15 + 0.12 * Math.sin(t * 4.2));
      vfx.sealHalo.mat.opacity = 0.72;
    }
  }
  // Permanent Ep 3 continuity: Briggs's crushed/charred dented gold pauldron is ALWAYS ON!
  if (chars.briggsPauldronDented) chars.briggsPauldronDented.visible = true;

  // Lighting defaults: Warm Sunlit Ivory-Marble Hunter Guild Hall!
  scene.background.setHex(activeScene <= 14 ? 0xefe6d6 : 0x05070c);
  lights.hemi.color.setHex(activeScene <= 14 ? 0xfff4e0 : 0x1a2844);
  lights.hemi.intensity = activeScene <= 14 ? 0.92 : 0.26;
  lights.key.color.setHex(activeScene <= 14 ? 0xffe8c4 : 0x4a76a8);
  lights.key.intensity = activeScene <= 14 ? 1.85 : 0.42;
  lights.key.position.set(14, 18, 14);
  lights.rim.color.setHex(activeScene <= 14 ? 0x8ad0ff : 0x38d8ff);
  lights.rim.intensity = activeScene <= 14 ? 1.15 : 0.95;
  lights.rim.position.set(-12, 14, -10);
  lights.warm.color.setHex(0xffb438);
  lights.warm.intensity = exploded && activeScene <= 14 ? 1.65 : 0.45;
  lights.warm.position.set(0, 3.6, -5.5);
  lights.cold.color.setHex(0x36c8ff);
  lights.cold.intensity = (!exploded && activeScene <= 14) ? 1.35 : 0.0;
  lights.cold.position.set(0, 3.4, -4.5);
  lights.accent.color.setHex(0x8852ff);
  lights.accent.intensity = 0.0;
  lights.accent.position.set(0, 3.4, 2.0);

  let camPos = V3(0, 3.4, 10);
  let camTgt = V3(0, 3.2, 0);
  let fov = 50;
  let blackFade = 0.0;
  let impactFlash = 0.0;

  // Keep crystal shards visible on floor after detonation (Sc 08..13)!
  if (exploded && activeScene <= 13) {
    animateCrystalShards(props.crystalShards, V3(DAIS_CENTER.x, DAIS_CENTER.y + 2.6, DAIS_CENTER.z), t - dropCrystal[1], 0.12);
  }

  // ==========================================================================
  // SCENE 01 — GRAND DOORS SWING OPEN & HUMBLED BRIGGS CARRIES 80KG PACK!
  // ==========================================================================
  if (activeScene === 1) {
    const s = scU(1);
    const sgDoors = segU('e4_s01_doors');
    const doorOpen = easeOutCubic(clamp(sgDoors.lt / 1.85));
    setRefs.doorL.rotation.y = lerp(0.0, 1.24, doorOpen);
    setRefs.doorR.rotation.y = lerp(0.0, -1.24, doorOpen);

    // Gary strides calmly in front; humbled bruised Briggs trudges behind hauling Gary's massive 80kg pack high over his shoulders!
    const gz = lerp(19.6, 11.4, smooth(s.u));
    const bz = lerp(22.0, 13.6, smooth(s.u));
    gary.root.visible = true;
    poseR15Stride(gary, -1.05, gz, Math.PI, t * 5.2, { strideLen: 0.62, liftH: 0.22, leanFwd: 0.06 });
    setFace(gary, 'hero_calm');

    briggs.root.visible = true;
    poseR15Stride(briggs, 1.25, bz, Math.PI, t * 4.6 + 1.2, { strideLen: 0.52, liftH: 0.16, crouch: 0.20, leanFwd: 0.34, armSwing: 0.18 });
    // Briggs grips the heavy pack straps tight over his dented shoulders!
    briggs.bones.upperArmL.rotation.set(-0.92, 0.14, -0.32);
    briggs.bones.lowerArmL.rotation.set(-1.28, 0, 0);
    briggs.bones.upperArmR.rotation.set(-0.92, -0.14, 0.32);
    briggs.bones.lowerArmR.rotation.set(-1.28, 0, 0);
    attachToBack(props.heavy_pack, briggs, [0.0, 0.84, -0.82], [0.16, 0, 0]);
    props.heavy_pack.scale.set(1.16, 1.18, 1.14);
    setFace(briggs, 'briggs_humbled');

    clerk.root.visible = true;
    poseR15Stance(clerk, -9.4, 8.5, Math.PI * 0.5, { breath: Math.sin(t * 2.5) });
    setFace(clerk, 'clerk_shock');
    placeSpectators(spectators, t, 'shock');

    // Heroic low front-3/4 push-in down crimson carpet (BOTH faces + towering 80kg pack + dented pauldron clear!)
    camPos.set(lerp(3.55, 2.85, s.u), lerp(3.30, 3.35, s.u), lerp(6.6, 5.8, s.u));
    camTgt.set(0.15, 3.25, lerp(18.6, 13.0, s.u));
    fov = 50;
  }

  // ==========================================================================
  // SCENE 02 — A-RANK GOBLIN KING CORE DROP & CLUE #1 CRYSTAL PULSE!
  // ==========================================================================
  else if (activeScene === 2) {
    const sgCore = segU('e4_s02_core');
    const sgCrowd = segU('e4_s02_crowd');
    const inCore = t < sgCrowd.a;

    briggs.root.visible = true;
    gary.root.visible = true;
    clerk.root.visible = true;
    placeSpectators(spectators, t, 'shock');

    const dropU = easeOutCubic(invLerp(0.8, 1.65, sgCore.lt));
    poseR15Stance(briggs, -5.65, 8.5, -Math.PI * 0.5, { crouch: 0.14 * (1 - dropU * 0.5), torsoPitch: lerp(0.28, 0.08, dropU), breath: Math.sin(t * 2.4) });
    attachToBack(props.heavy_pack, briggs, [0.0, 0.30, -0.82], [0.06, 0, 0]);
    setFace(briggs, 'briggs_serious');

    // Core arcs smoothly from Briggs's hand onto exact marble counter surface (`Y = 1.48m`)!
    props.monster_core.visible = true;
    const coreP = V3(lerp(-6.45, COUNTER_TOP.x, dropU), lerp(2.65, COUNTER_TOP.y, dropU), COUNTER_TOP.z);
    props.monster_core.position.copy(coreP);
    props.monster_core.rotation.set(0, t * 2.4, 0);
    if (dropU < 0.95) solveR15ArmIK(briggs, 'R', coreP);
    else {
      briggs.bones.upperArmR.rotation.set(-0.65, 0, 0.18);
      briggs.bones.lowerArmR.rotation.set(-0.55, 0, 0);
    }
    if (sgCore.lt >= 1.55 && sgCore.lt < 2.2) {
      triggerImpactBurst(vfx, V3(COUNTER_TOP.x, COUNTER_TOP.y + 0.55, COUNTER_TOP.z), sgCore.lt - 1.55, 0xffd24a, 0.72);
    }
    lights.warm.position.set(COUNTER_TOP.x, COUNTER_TOP.y + 1.2, COUNTER_TOP.z);
    lights.warm.intensity = 1.45;

    poseR15Stance(gary, -3.1, 6.2, -2.55, { crouch: 0.04, breath: Math.sin(t * 2.0) });
    setFace(gary, 'hero_calm');

    const clkShock = easeOutCubic(invLerp(1.50, 1.95, sgCore.lt));
    poseR15Stance(clerk, -9.35 - clkShock * 0.25, 8.5, Math.PI * 0.5, { crouch: 0.08 + clkShock * 0.10, torsoPitch: lerp(0.18, -0.14, clkShock), headPitch: lerp(0.12, -0.10, clkShock) });
    clerk.bones.upperArmL.rotation.set(-0.75 - clkShock * 0.45, 0, -0.22 - clkShock * 0.18);
    clerk.bones.upperArmR.rotation.set(-0.75 - clkShock * 0.45, 0, 0.22 + clkShock * 0.18);
    setFace(clerk, 'clerk_shock');

    if (inCore) {
      // Unobstructed SOUTH-FRONT open counter shot: Briggs front-3/4 + blazing Goblin King Core 100% visible on marble + shocked Clerk!
      camPos.set(lerp(-3.5, -4.1, sgCore.u), lerp(3.75, 3.55, sgCore.u), lerp(14.2, 13.5, sgCore.u));
      camTgt.set(-7.15, 2.45, 8.5);
      fov = 48;
    } else {
      // Crowd murmurs + Vance begins descending rear marble stairs (Clue #1 golden crystal shimmer visible behind!)
      vance.root.visible = true;
      const vz = lerp(-10.5, -7.2, sgCrowd.u);
      const vy = lerp(4.2, 0.8, sgCrowd.u);
      poseR15Stride(vance, 8.4, vz, 0.0, t * 4.5, { floorY: vy, strideLen: 0.45, liftH: 0.18 });
      setFace(vance, 'vance_smug');
      camPos.set(lerp(4.4, 3.2, sgCrowd.u), 3.6, lerp(11.6, 9.8, sgCrowd.u));
      camTgt.set(0.6, 3.2, -4.5);
      fov = 50;
    }
  }

  // ==========================================================================
  // SCENE 03 — DIRECTOR VANCE DESCENDS & ACCUSES GARY!
  // ==========================================================================
  else if (activeScene === 3) {
    const sgV = segU('e4_s03_vance');
    const sgA = segU('e4_s03_accuse');
    const inAccuse = t >= sgA.a;

    gary.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    props.monster_core.visible = true;
    props.monster_core.position.set(COUNTER_TOP.x, COUNTER_TOP.y, COUNTER_TOP.z);
    props.monster_core.rotation.y = t * 2.2;
    placeSpectators(spectators, t, 'idle');

    poseR15Stance(gary, 0.2, 8.2, Math.PI, { crouch: 0.04, breath: Math.sin(t * 2.0) });
    setFace(gary, 'hero_half_lid');

    poseR15Stance(briggs, -2.3, 8.8, Math.PI - 0.15, { crouch: 0.10, torsoPitch: 0.10 });
    attachToBack(props.heavy_pack, briggs, [0.0, 0.30, -0.82], [0.06, 0, 0]);
    setFace(briggs, 'briggs_grit');

    if (!inAccuse) {
      const vz = lerp(-2.4, 2.6, smooth(sgV.u));
      const vx = lerp(3.2, 0.15, smooth(sgV.u));
      poseR15Stride(vance, vx, vz, -0.25 * (1 - sgV.u), t * 5.0, { strideLen: 0.60, liftH: 0.20 });
      setFace(vance, 'vance_smug');
      camPos.set(lerp(3.6, 2.8, sgV.u), lerp(3.0, 3.2, sgV.u), lerp(8.4, 7.6, sgV.u));
      camTgt.set(lerp(1.4, 0.2, sgV.u), 3.6, lerp(-0.8, 2.6, sgV.u));
      fov = 48;
    } else {
      const pace = smooth(sgA.u);
      poseR15Stance(vance, 0.15, lerp(2.6, 3.15, pace), 0.0, { crouch: 0.06, torsoYaw: -0.18 + Math.sin(sgA.u * Math.PI * 2) * 0.14, headPitch: -0.04, breath: Math.sin(t * 3.0) });
      // Vance jabs his gold-signet right finger accusingly twice on key syllables!
      const jab = Math.sin(sgA.u * Math.PI * 2.0) * 0.30;
      vance.bones.upperArmR.rotation.set(-1.32 - jab, -0.15, 0.18);
      vance.bones.lowerArmR.rotation.set(-0.22 - Math.max(0, -jab) * 0.4, 0, 0);
      setFace(vance, 'vance_smug');
      camPos.set(lerp(3.2, 2.8, sgA.u), 3.55, lerp(9.4, 8.8, sgA.u));
      camTgt.set(0.15, 3.55, 2.6);
      fov = 46;
    }
  }

  // ==========================================================================
  // SCENE 04 — BRIGGS DEFENDS GARY WITH BROKEN HILT & VANCE POINTS AT CRYSTAL!
  // ==========================================================================
  else if (activeScene === 4) {
    const sgStep = segU('e4_s04_step');
    const sgDef = segU('e4_s04_defend');
    const sgPt = segU('e4_s04_point');
    const sgDare = segU('e4_s04_dare');
    const vanceTurn = t >= sgPt.a;

    gary.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    placeSpectators(spectators, t, 'idle');

    // Heavy pack set cleanly on the floor beside Gary so Briggs fights/steps unencumbered!
    props.heavy_pack.visible = true;
    props.heavy_pack.position.set(2.5, 0.0, 8.4);
    props.heavy_pack.rotation.y = -0.35;

    poseR15Stance(gary, 1.5, 7.6, Math.PI, { crouch: 0.04, breath: Math.sin(t * 2.0) });
    setFace(gary, 'hero_calm');

    // Briggs steps cleanly IN FRONT of Gary gripping his broken Ep 3 sword hilt!
    const stepU = easeOutCubic(clamp((t - sgStep.a) / Math.max(0.5, sgStep.dur)));
    const bx = lerp(-2.3, -0.15, stepU);
    const bz = lerp(8.8, 5.8, stepU);
    if (stepU < 0.92) {
      poseR15Stride(briggs, bx, bz, Math.PI, t * 5.8, { strideLen: 0.64, liftH: 0.24 });
    } else {
      poseR15Stance(briggs, -0.15, 5.8, Math.PI, { crouch: 0.14, torsoPitch: 0.10, breath: Math.sin(t * 2.8) });
    }
    const hiltEmph = Math.sin(clamp((t - sgDef.a) / Math.max(0.5, sgDef.dur)) * Math.PI * 2.0) * 0.22;
    briggs.bones.upperArmR.rotation.set(-0.98 - hiltEmph, 0.18, 0.22);
    briggs.bones.lowerArmR.rotation.set(-0.72 + hiltEmph * 0.5, 0, 0);
    attachToHand(props.broken_sword_hilt, briggs, 'R', [0, 0, 0.04], [0.22, 0, 0]);
    setFace(briggs, 'briggs_grit');

    if (!vanceTurn) {
      poseR15Stance(vance, -2.2, 2.0, 0.35, { crouch: 0.05 });
      setFace(vance, 'vance_narrow');
      // Unobstructed RIGHT-FLANK hero 2-shot framing Briggs's fierce front face + raised broken hilt + Gary behind him (ZERO Vance occlusion!)
      camPos.set(lerp(3.5, 3.1, sgDef.u), 3.40, lerp(0.8, 1.3, sgDef.u));
      camTgt.set(0.35, 3.35, 6.2);
      fov = 48;
    } else {
      // Vance laughs sharply & sweeps his arm pointing back at the towering sapphire Awakening Crystal!
      const ptU = easeOutCubic(clamp((t - sgPt.a) / 1.4));
      poseR15Stance(vance, 0.0, 2.2, lerp(0.0, -0.52, ptU), { crouch: 0.05, torsoYaw: lerp(0, -0.45, ptU), headYaw: 0.42 });
      vance.bones.upperArmL.rotation.set(-1.35 * ptU, 0.45 * ptU, -0.65 * ptU);
      vance.bones.lowerArmL.rotation.set(-0.18, 0, 0);
      setFace(vance, t < sgDare.a ? 'vance_laugh' : 'vance_smug');
      camPos.set(lerp(-4.8, -5.2, sgDare.u), 3.55, lerp(7.8, 8.2, sgDare.u));
      camTgt.set(-0.2, 3.55, -0.6);
      fov = 50;
    }
  }

  // ==========================================================================
  // SCENE 05 — THE RETEST & CLUE #2 (`RANK E — POWER: 12` + THUMB PETAL CRACK!)
  // ==========================================================================
  else if (activeScene === 5) {
    const sgSteps = segU('e4_s05_steps');
    const sgPalm = segU('e4_s05_palm');
    const sgE12 = segU('e4_s05_e12');

    gary.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    placeSpectators(spectators, t, 'idle');

    poseR15Stance(briggs, -3.4, 4.2, Math.PI + 0.35, { crouch: 0.10 });
    attachToHand(props.broken_sword_hilt, briggs, 'R', [0, 0, 0.04], [0.22, 0, 0]);
    setFace(briggs, 'briggs_serious');

    poseR15Stance(vance, 5.8, 4.4, Math.PI - 0.55, { crouch: 0.06 });
    setFace(vance, 'vance_smug');

    if (t < sgPalm.a) {
      // Gary walks calmly up the 3 gilded steps onto the Crystal Dais!
      const gz = lerp(3.4, -3.55, smooth(sgSteps.u));
      const gy = lerp(0.0, DAIS_CENTER.y, smooth(invLerp(0.45, 0.92, sgSteps.u)));
      poseR15Stride(gary, 0.0, gz, Math.PI, t * 4.8, { floorY: gy, strideLen: 0.56, liftH: 0.22 });
      setFace(gary, 'hero_calm');
      camPos.set(lerp(5.2, 4.5, sgSteps.u), 3.6, lerp(-0.6, -1.5, sgSteps.u));
      camTgt.set(0.0, 3.5, -4.4);
      fov = 48;
    } else {
      // Gary stands open side-3/4 on the gilded dais pressing his right palm cleanly onto the sapphire monolith!
      poseR15Stance(gary, -1.15, -3.75, Math.PI - 0.65, { floorY: DAIS_CENTER.y, crouch: 0.04, torsoYaw: 0.16, headYaw: 0.18, breath: Math.sin(t * 2.2) });
      const reach = easeOutCubic(clamp(sgPalm.lt / 1.1));
      const palmTgt = V3(lerp(-0.65, -0.22, reach), DAIS_CENTER.y + 2.58, lerp(-4.15, -4.72, reach));
      solveR15ArmIK(gary, 'R', palmTgt, V3(0.55, -0.35, -0.45));
      setFace(gary, 'hero_calm');

      if (t >= sgE12.a + 0.85) {
        // Diegetic cold-grey `HUNTER REGISTRY / RANK E / POWER : 12` panel positioned cleanly ABOVE Gary's head (ZERO overlap!)
        setRefs.e12Panel.mesh.visible = true;
        const pop = easeOutBack(clamp((t - (sgE12.a + 0.85)) / 0.28));
        setRefs.e12Panel.mesh.position.set(0.28, 6.08, -4.65);
        setRefs.e12Panel.mesh.scale.setScalar(clamp(pop, 0.05, 0.96));
        setRefs.e12Panel.mesh.rotation.y = 0.38;
      }
      if (t >= sgE12.b - 0.38) {
        lights.warm.position.set(0.0, DAIS_CENTER.y + 2.6, -4.7);
        lights.warm.intensity = 1.85;
      }

      // Clean open front-side retest framing: Gary's calm face + palm on sapphire + 100% UNCROPPED `RANK E / 12` ABOVE his head!
      camPos.set(lerp(4.65, 4.05, sgE12.u), lerp(4.25, 4.35, sgE12.u), lerp(2.55, 2.05, sgE12.u));
      camTgt.set(-0.15, 4.45, -4.65);
      fov = 52;
    }
  }

  // ==========================================================================
  // SCENE 06 — HALL ERUPTS LAUGHING & VICE-MASTER KAEL SHOVES BRIGGS!
  // ==========================================================================
  else if (activeScene === 6) {
    const sgLaugh = segU('e4_s06_laugh');
    const sgMock = segU('e4_s06_mock');
    const sgKael = segU('e4_s06_kael');
    const sgShove = segU('e4_s06_shove');

    gary.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    setRefs.e12Panel.mesh.visible = true;
    setRefs.e12Panel.mesh.rotation.y = 0.25;
    placeSpectators(spectators, t, t < sgKael.a ? 'laugh' : 'shock');

    poseR15Stance(gary, 0.0, -3.55, 0.0, { floorY: DAIS_CENTER.y, crouch: 0.04, breath: Math.sin(t * 2.0) });
    setFace(gary, 'hero_half_lid');

    if (t < sgKael.a) {
      // Vance and crowd erupt in cruel laughter!
      poseR15Stance(vance, 0.6, 2.2, 0.20, { crouch: 0.08, torsoPitch: -0.14 + 0.06 * Math.sin(t * 14), headPitch: -0.22 });
      vance.bones.upperArmR.rotation.set(-1.15, -0.15, 0.35);
      vance.bones.lowerArmR.rotation.set(-0.35, 0, 0);
      setFace(vance, 'vance_laugh');

      poseR15Stance(briggs, -3.2, 4.4, 0.85, { crouch: 0.16, torsoPitch: 0.14 });
      attachToHand(props.broken_sword_hilt, briggs, 'R', [0, 0, 0.04], [0.22, 0, 0]);
      setFace(briggs, 'briggs_grit');

      camPos.set(lerp(3.6, 3.0, sgMock.u), 3.4, lerp(6.8, 6.2, sgMock.u));
      camTgt.set(0.4, 3.5, 2.2);
      fov = 46;
    } else if (t < sgShove.a) {
      // A-Rank Vice-Master Kael strides forward spinning his 3.6m Lightning Halberd!
      kael.root.visible = true;
      const kx = lerp(6.2, 1.4, smooth(sgKael.u));
      const kz = lerp(2.2, 0.8, smooth(sgKael.u));
      poseR15Stride(kael, kx, kz, -1.15 + sgKael.u * 0.4, t * 5.6, { strideLen: 0.68, liftH: 0.24 });
      animateKaelCape(chars.kaelCape, t, 1.5, 0.5);
      // Dynamic spinning halberd twirl!
      kael.bones.upperArmR.rotation.set(-1.05, 0, 0.35);
      kael.bones.lowerArmR.rotation.set(-0.45, 0, 0);
      attachToHand(props.lightning_halberd, kael, 'R', [0, 0, 0], [sgKael.u * Math.PI * 2.0, 0.25, 0]);
      setFace(kael, 'kael_fierce');

      // Violet crackling lightning bolts hugging the halberd!
      lights.accent.intensity = 1.8;
      lights.accent.position.set(kx, 3.2, kz);
      for (let i = 0; i < 3; i++) {
        const b = vfx.bolts[i];
        b.mesh.visible = true;
        b.mesh.position.set(kx + Math.sin(t * 14 + i) * 0.4, 2.8 + i * 0.3, kz);
        b.mesh.rotation.set(t * 7 + i, i * 2.1, t * 5);
        b.mat.opacity = 0.85;
      }

      poseR15Stance(vance, -2.6, 3.4, 0.45);
      setFace(vance, 'vance_smug');
      poseR15Stance(briggs, -1.8, 2.4, 1.15, { crouch: 0.16 });
      setFace(briggs, 'briggs_grit');

      camPos.set(lerp(3.8, 3.2, sgKael.u), 3.45, lerp(8.8, 8.2, sgKael.u));
      camTgt.set(kx, 3.2, kz);
      fov = 50;
    } else {
    // Kael shoves Briggs hard onto the white marble, strides forward, & aims blazing spear tip inches from Gary's throat!
      kael.root.visible = true;
      const shoveU = easeOutCubic(clamp(sgShove.lt / 1.35));
      const aimU = easeOutCubic(invLerp(1.35, 3.65, sgShove.lt));
      const kz = lerp(2.6, 1.45, aimU);
      if (aimU > 0.05 && aimU < 0.88) {
        poseR15Stride(kael, 0.25, kz, Math.PI, t * 5.2, { strideLen: 0.48, liftH: 0.18, crouch: 0.14 });
      } else {
        poseR15Stance(kael, 0.25, kz, Math.PI, { crouch: 0.14, torsoYaw: lerp(-0.55, 0.12, aimU) });
      }
      animateKaelCape(chars.kaelCape, t, 1.8, 0.7);
      kael.bones.upperArmR.rotation.set(-1.35, -0.10, 0.12);
      kael.bones.lowerArmR.rotation.set(-0.20, 0, 0);
      attachToHand(props.lightning_halberd, kael, 'R', [0, 0, 0.0], [Math.PI * 0.5 + 0.06, 0, 0]);
      // Off-hand grips Halberd_OffHandSocket cleanly!
      props.lightning_halberd.updateMatrixWorld(true);
      props.halberdOffHand.getWorldPosition(_wp);
      solveR15ArmIK(kael, 'L', _wp);
      setFace(kael, 'kael_fierce');

      // Briggs blasted left onto marble floor!
      const bPos = ballisticBounce(V3(-1.4, 0.35, 1.4), V3(-5.2, 2.8, 3.8), Math.max(0, sgShove.lt - 0.15), 0.0, 22.0, 0.32, 0.75);
      poseR15SkidFall(briggs, bPos.pos.x, bPos.pos.y, bPos.pos.z, 1.35, shoveU, { leanBack: -1.05 });
      setFace(briggs, 'briggs_flinch');

      poseR15Stance(vance, -3.4, 5.2, Math.PI - 0.3);
      setFace(vance, 'vance_smug');
      lights.accent.intensity = 1.9;
      lights.accent.position.set(0.2, 3.3, -1.6);

      camPos.set(lerp(8.6, 8.2, sgShove.u), 3.45, lerp(1.6, -0.8, sgShove.u));
      camTgt.set(lerp(-1.0, 0.0, aimU), 3.15, lerp(1.2, -1.4, aimU));
      fov = 52;
    }
  }

  // ==========================================================================
  // SCENE 07 — SPEAR AT THROAT & GARY'S CALM WARNING ("IT DOESN'T KNOW QI")!
  // ==========================================================================
  else if (activeScene === 7) {
    const s = scU(7);
    const sgQi = segU('e4_s07_qi');

    gary.root.visible = true;
    kael.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    placeSpectators(spectators, t, 'shock');

    // Flicker scanner readout from `E-12` to `ERROR / ???` in final second before silence drop!
    const isErr = t >= sgQi.a + 1.2;
    setRefs.e12Panel.mesh.visible = !isErr;
    setRefs.errPanel.mesh.visible = isErr;
    setRefs.e12Panel.mesh.rotation.y = 0.20;
    setRefs.errPanel.mesh.rotation.y = 0.20;

    // Trembling crystal shake before detonation!
    const vib = isErr ? Math.sin(t * 70) * 0.06 : Math.sin(t * 38) * 0.02;
    props.awakening_crystal.position.set(DAIS_CENTER.x + vib, DAIS_CENTER.y, DAIS_CENTER.z);

    const pressK = easeOutCubic(invLerp(0.0, 2.4, t - segMap.e4_s07_warn.start)) * 0.25;
    poseR15Stance(kael, 0.20, 1.45 - pressK, Math.PI, { crouch: 0.14 + pressK * 0.2, torsoYaw: 0.12, breath: Math.sin(t * 3.0) });
    animateKaelCape(chars.kaelCape, t, 1.3, 0.3);
    kael.bones.upperArmR.rotation.set(-1.38, -0.10, 0.10);
    kael.bones.lowerArmR.rotation.set(-0.18, 0, 0);
    attachToHand(props.lightning_halberd, kael, 'R', [0, 0, 0.0], [Math.PI * 0.5 + 0.04, 0, 0]);
    props.lightning_halberd.updateMatrixWorld(true);
    props.halberdOffHand.getWorldPosition(_wp);
    solveR15ArmIK(kael, 'L', _wp);
    setFace(kael, 'kael_fierce');

    // Gary completely unfazed — glances slightly back toward the trembling crystal & opens his shoulders as Qi awakens!
    const glanceYaw = t >= segMap.e4_s07_glance.start ? 0.42 : 0.05;
    const qiShift = easeOutCubic(invLerp(sgQi.a, sgQi.b, t));
    poseR15Stance(gary, 0.0, -3.55 + qiShift * 0.22, 0.0, { floorY: DAIS_CENTER.y, crouch: 0.04, torsoYaw: -0.18 * qiShift, headYaw: glanceYaw, breath: Math.sin(t * 1.8) });
    setFace(gary, t >= sgQi.a ? 'hero_glow_eyes' : 'hero_half_lid');

    poseR15Kneel(briggs, -4.6, 3.8, 0.9, 0.25);
    setFace(briggs, 'briggs_flinch');
    poseR15Stance(vance, -3.8, 6.2, Math.PI - 0.3);
    setFace(vance, 'vance_smug');

    lights.accent.intensity = 1.65;
    lights.accent.position.set(0.2, 3.5, -1.8);
    lights.warm.intensity = isErr ? 2.6 : 1.1;
    lights.warm.position.set(0, 3.4, -5.4);

    // Wide 90° open-flank standoff showing BOTH full fighters + ENTIRE glowing crescent halberd + cracking crystal!
    camPos.set(lerp(8.8, 8.2, s.u), lerp(3.55, 3.65, s.u), lerp(-0.8, -1.4, s.u));
    camTgt.set(0.0, 3.55, lerp(-1.2, -2.0, s.u));
    fov = 52;
  }

  // ==========================================================================
  // SCENE 08 — 0.65s SILENCE DROP -> AWAKENING CRYSTAL EXPLODES -> 5-PETAL SEAL!
  // ==========================================================================
  else if (activeScene === 8) {
    const s = scU(8);
    const inSil = t < dropCrystal[1];
    const dtExp = Math.max(0, t - dropCrystal[1]);

    gary.root.visible = true;
    kael.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    placeSpectators(spectators, t, inSil ? 'shock' : 'shield');

    poseR15Stance(gary, 0.0, -2.8, 0.0, { floorY: DAIS_CENTER.y, crouch: 0.06, breath: Math.sin(t * 2.0) });
    setFace(gary, 'hero_glow_eyes');

    poseR15Stance(kael, 0.2, 0.6 + (inSil ? 0 : easeOutCubic(clamp(dtExp / 0.5)) * 1.4), Math.PI, { crouch: 0.22, torsoPitch: inSil ? 0.1 : -0.18 });
    animateKaelCape(chars.kaelCape, t, inSil ? 0.6 : 2.8, inSil ? 0 : 1.0);
    attachToHand(props.lightning_halberd, kael, 'R', [0, 0, 0], [Math.PI * 0.5 + 0.22, 0, 0]);
    setFace(kael, inSil ? 'kael_fierce' : 'kael_shock');

    poseR15Kneel(briggs, -4.6, 3.8, 0.9, 0.55);
    setFace(briggs, 'briggs_stunned');
    poseR15Stance(vance, -3.6, 6.2, Math.PI - 0.3, { crouch: 0.24, torsoPitch: -0.22 });
    setFace(vance, 'vance_shock');

    if (inSil) {
      // Dead silence vacuum: crystal trembles violently with blazing gold veins!
      const vib = Math.sin(t * 95) * 0.10;
      props.awakening_crystal.position.set(DAIS_CENTER.x + vib, DAIS_CENTER.y, DAIS_CENTER.z);
      setRefs.errPanel.mesh.visible = true;
      lights.warm.intensity = 3.4;
      camPos.set(4.5, 3.65, -2.3);
      camTgt.set(0.0, 3.45, -5.2);
      fov = 46;
    } else {
      if (dtExp < 0.06) impactFlash = 1.0;
      const blastP = V3(DAIS_CENTER.x, DAIS_CENTER.y + 2.75, DAIS_CENTER.z);
      triggerImpactBurst(vfx, blastP, dtExp, 0xffcc42, 1.35);
      // Expanding thin band-pass golden detonation ring!
      if (dtExp < 0.72) {
        const ru = dtExp / 0.72;
        vfx.shockGold.mesh.visible = true;
        vfx.shockGold.mesh.position.copy(blastP);
        vfx.shockGold.mesh.rotation.set(0, 0.5, 0);
        vfx.shockGold.mesh.scale.setScalar(0.8 + easeOutCubic(ru) * 6.5);
        vfx.shockGold.mat.opacity = 0.88 * (1 - ru);
      }
      updateSwirlingPetals(vfx, blastP, t, clamp(dtExp / 0.4) * 0.94, 1.35);
      lights.warm.intensity = 3.2;
      lights.warm.position.copy(blastP);

      // Wide heroic open-flank pull-back framing Gary + exploding sapphire shards + spinning golden 5-petal seal!
      const pullU = easeOutCubic(clamp(dtExp / 1.8));
      const shake = dtExp < 0.35 ? Math.sin(dtExp * 75) * 0.22 * (1 - dtExp / 0.35) : 0;
      camPos.set(lerp(6.8, 8.2, pullU) + shake, lerp(3.7, 4.0, pullU), lerp(1.0, 3.8, pullU));
      camTgt.set(0.0, 3.4, -4.6);
      fov = 52;
    }
  }

  // ==========================================================================
  // SCENE 09 — EXCHANGE 1: TWO-FINGER LIGHTNING SPEAR CATCH + GOLD QI SURGE!
  // ==========================================================================
  else if (activeScene === 9) {
    const sgLunge = segU('e4_s09_lunge');
    const sgCatch = segU('e4_s09_catch');
    const sgSurge = segU('e4_s09_surge');

    gary.root.visible = true;
    kael.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    placeSpectators(spectators, t, 'shock');

    poseR15Stance(briggs, -8.2, 10.6, 2.6, { crouch: 0.08 });
    setFace(briggs, 'briggs_stunned');
    // Keep Vance strictly off to the far-left flank so he NEVER enters the Sc 09 camera-to-Kael sightline!
    poseR15Stance(vance, -7.8, 14.4, Math.PI - 0.35, { crouch: 0.10 });
    setFace(vance, 'vance_shock');

    // ========================================================================
    // 4-PHASE KINETIC SPEAR CATCH (ZERO CHEST CLIPPING & ZERO STATIC HOLD!)
    //   1. `e4_s09_lunge` (104.75..109.55): Kael coils back -> charges lightning -> ROCKETS in!
    //   2. `e4_s09_catch` first beat (109.55..111.15): Cyan Flash sidestep + Two-Finger Snap Catch!
    //   3. `e4_s09_catch` tension (111.15..115.55): Kael strains pushing hard; Gary effortlessly
    //      DEFLECTS/TILTS the halberd shaft UPWARD 24° so crescent blade rises cleanly ABOVE his
    //      shoulder (ZERO blade-through-chest clipping!) with crackling lightning arcs!
    //   4. `e4_s09_surge` (115.55..121.10): Gary twists & blasts Golden Qi rings down the spear,
    //      buckling Kael skidding backward & shattering marble beneath Kael's boots!
    // ========================================================================
    const catchT = sgCatch.a + 1.45;
    const hs = applyHitstop(t, catchT, 0.067);
    const tE = hs.tEff;

    const coilU = clamp((tE - sgLunge.a) / Math.max(0.5, sgLunge.dur * 0.45));
    const thrustU = easeInQuart(invLerp(sgLunge.a + sgLunge.dur * 0.42, catchT, tE));
    const strainU = smooth(invLerp(catchT + 0.10, sgSurge.a - 0.15, tE));
    const surgeU = easeOutCubic(clamp((tE - sgSurge.a) / Math.max(0.6, sgSurge.dur * 0.72)));

    // Kael coils at -6.4 -> rockets forward to -2.55 -> strains pressing +0.30 -> blasted back -2.55!
    const deflectUp = easeOutCubic(invLerp(catchT + 0.05, sgSurge.a - 0.35, tE)) * 0.48;
    const strainTremor = (tE > catchT && tE < sgSurge.a) ? Math.sin(t * 42) * 0.045 : 0;
    const kx = lerp(-6.40, -2.55, thrustU) + strainU * 0.30 - surgeU * 2.55 + strainTremor + hs.vib * 0.08;
    const kz = 3.0;
    const kaelPitch = lerp(-0.14 * coilU, 0.22, thrustU) - deflectUp * 0.22 - surgeU * 0.52;
    poseR15Stance(kael, kx, kz, Math.PI * 0.5, {
      crouch: lerp(0.16, 0.26, thrustU) + strainU * 0.06 - surgeU * 0.12,
      torsoPitch: kaelPitch,
      torsoYaw: lerp(-0.34 * coilU, -0.12, thrustU) + surgeU * 0.28,
    });
    animateKaelCape(chars.kaelCape, t, 2.6 + thrustU * 1.4, 0.9);

    // Deflect pitch cleanly lifts the spear blade UPWARD (`Y > 4.4m`, ABOVE Gary's shoulder — ZERO chest pierce!)
    const armPitch = lerp(-1.18, -1.42, thrustU) - deflectUp * 0.72 + surgeU * 0.42;
    kael.bones.upperArmR.rotation.set(armPitch, 0, 0.10);
    kael.bones.lowerArmR.rotation.set(-0.14 - surgeU * 0.45, 0, 0);
    attachToHand(props.lightning_halberd, kael, 'R', [0, 0, 0], [Math.PI * 0.5 + 0.02 - deflectUp * 0.50, 0, 0]);
    kael.root.updateMatrixWorld(true);
    props.lightning_halberd.updateMatrixWorld(true);
    props.halberdOffHand.getWorldPosition(_wp);
    solveR15ArmIK(kael, 'L', _wp);
    setFace(kael, t >= sgSurge.a ? 'kael_shock' : (t >= catchT + 0.5 ? 'kael_strain' : 'kael_fierce'));

    // Gary waits poised -> vanishes in Cyan Flash sidestepping cleanly OUTSIDE spear centerline (`Z = 2.15`) -> pins CatchSocket!
    const sideU = easeOutCubic(invLerp(sgCatch.a - 0.10, catchT - 0.10, tE));
    const gx = lerp(3.35, 1.40, sideU) + strainU * 0.10 - surgeU * 0.32;
    const gz = lerp(3.00, 2.15, sideU);
    poseR15Stance(gary, gx, gz, -Math.PI * 0.5, {
      crouch: lerp(0.06, 0.16, sideU) + strainU * 0.04,
      torsoYaw: lerp(0.0, 0.46, sideU) - surgeU * 0.38,
      torsoPitch: lerp(0.02, 0.10, sideU) + surgeU * 0.14,
      headYaw: -0.26 * sideU,
    });
    setFace(gary, t >= catchT ? 'hero_glow_eyes' : 'hero_battle');

    props.lightning_halberd.updateMatrixWorld(true);
    props.halberdCatch.getWorldPosition(_wp2);
    if (t >= catchT - 0.10 && t < sgSurge.a + sgSurge.dur * 0.58) {
      // Exact 2-bone Arm IK pins Gary's bare hand directly onto `Halberd_CatchSocket` throughout the deflection & tension!
      solveR15ArmIK(gary, 'R', _wp2, V3(0.45, -0.35, 0.55));
      gary.bones.upperArmL.rotation.set(-0.35, 0, -0.32 - strainU * 0.18);
      gary.bones.lowerArmL.rotation.set(-0.65, 0, 0);
    } else if (t >= sgSurge.a + sgSurge.dur * 0.58) {
      // Sharp martial-arts wrist snap release after Qi shock blasts Kael back!
      gary.bones.upperArmR.rotation.set(-1.24, 0.25, 0.26);
      gary.bones.lowerArmR.rotation.set(-0.28, 0, 0);
    }

    // Cyan sidestep ghost afterimages right behind Gary during sidestep + catch!
    if (t >= sgCatch.a - 0.10 && t <= catchT + 1.10) {
      const cu = invLerp(sgCatch.a - 0.10, catchT + 1.10, t);
      vfx.cyanSidestep.group.visible = true;
      for (let i = 0; i < vfx.cyanSidestep.ghosts.length; i++) {
        const gh = vfx.cyanSidestep.ghosts[i];
        gh.group.position.set(3.45 - i * 0.65, 0.0, 3.05 - i * 0.28);
        gh.group.rotation.y = -Math.PI * 0.5;
        gh.mat.opacity = (0.44 - i * 0.12) * (1 - cu);
      }
    }

    // Crackling violet lightning arcs dancing down the halberd during the Kael tension push!
    if (t >= sgLunge.a + sgLunge.dur * 0.4 && t < sgSurge.a) {
      for (let i = 0; i < 3; i++) {
        const b = vfx.bolts[i];
        b.mesh.visible = true;
        b.mesh.position.set(lerp(kx + 1.2, _wp2.x, (i + 0.5) / 3), _wp2.y + Math.sin(t * 22 + i) * 0.16, _wp2.z);
        b.mesh.rotation.set(t * 9 + i, Math.PI * 0.5, i * 1.4);
        b.mat.opacity = 0.85;
      }
    }

    if (hs.frozen) impactFlash = 1.0;
    if (t >= catchT) triggerImpactBurst(vfx, _wp2, t - catchT, 0xffd24a, 1.10);

    // Golden Qi Surge Rings racing down the halberd shaft straight into Kael's gauntlets + marble floor burst!
    if (t >= sgSurge.a) {
      const dtS = t - sgSurge.a;
      for (let i = 0; i < vfx.surgeRings.length; i++) {
        const ru = (dtS * 2.4 - i * 0.22) % 1.0;
        const rg = vfx.surgeRings[i];
        rg.mesh.visible = dtS < 2.6 && ru >= 0;
        if (rg.mesh.visible) {
          rg.mesh.position.set(lerp(_wp2.x, kx + 0.5, ru), lerp(_wp2.y, 2.85, ru), _wp2.z);
          rg.mesh.rotation.set(0, Math.PI * 0.5, 0);
          rg.mesh.scale.setScalar(0.85 + ru * 1.45);
          rg.mat.opacity = 0.94 * (1 - ru * 0.45);
        }
      }
      animateMarbleDebris(setRefs.marbleDebris, V3(kx, 0.2, kz), dtS - 0.25);
      lights.warm.intensity = 2.8;
      lights.warm.position.copy(_wp2);
    } else {
      lights.accent.intensity = 2.1;
      lights.accent.position.copy(_wp2);
    }

    // Dynamic wide 90° open flank tracking the thrust -> tightening subtly during the strained catch -> pulling cleanly to Z<=15.0 (well clear of open doors!)
    const camX = lerp(-0.6, 0.1, thrustU) - strainU * 0.35 - surgeU * 0.85;
    const camZ = lerp(14.2, 12.8, thrustU) - strainU * 0.85 + surgeU * 1.45;
    camPos.set(camX, lerp(3.45, 3.65, strainU), camZ);
    camTgt.set(lerp(-0.4, -0.1, thrustU) - surgeU * 0.75, lerp(3.25, 3.50, strainU), 2.5);
    fov = 52;
  }

  // ==========================================================================
  // SCENE 10 — EXCHANGE 2: CYCLONE SWEEP SHEARS RAIL -> HIGH BLADE-VAULT FLIP!
  // ==========================================================================
  else if (activeScene === 10) {
    const sgSw = segU('e4_s10_sweep');
    const sgVt = segU('e4_s10_vault');
    const shearT = sgSw.a + sgSw.dur * 0.52;
    setRefs.railIntact.visible = t < shearT;
    setRefs.railSheared.visible = t >= shearT;

    gary.root.visible = true;
    kael.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    placeSpectators(spectators, t, 'shock');

    poseR15Stance(briggs, -6.6, 10.6, 2.7);
    setFace(briggs, 'briggs_stunned');
    poseR15Stance(vance, -3.6, 16.4, Math.PI - 0.2);
    setFace(vance, 'vance_shock');

    // Kael whips a roaring 360° Violet Cyclone Sweep shearing the marble balustrade!
    const spinAng = lerp(Math.PI * 0.5, Math.PI * 0.5 + Math.PI * 2.6, smooth(clamp((t - sgSw.a) / (sgSw.dur + 1.4))));
    poseR15Stance(kael, -2.2, 2.2, spinAng, { crouch: 0.24, torsoPitch: 0.16 });
    animateKaelCape(chars.kaelCape, t, 2.4, 0.72);
    kael.bones.upperArmR.rotation.set(-1.45, 0, 0.25);
    kael.bones.lowerArmR.rotation.set(-0.14, 0, 0);
    attachToHand(props.lightning_halberd, kael, 'R', [0, 0, 0], [Math.PI * 0.5, 0, 0]);
    props.lightning_halberd.updateMatrixWorld(true);
    props.halberdOffHand.getWorldPosition(_wp);
    solveR15ArmIK(kael, 'L', _wp);
    setFace(kael, 'kael_fierce');

    // Swirling double-layer violet-cyan crescent slash ribbon!
    const arcAlpha = t < sgVt.a + 1.4 ? 0.90 : clamp(1 - (t - (sgVt.a + 1.4)) / 0.6) * 0.90;
    vfx.halberdArc.mesh.visible = arcAlpha > 0.04;
    vfx.halberdArc.mesh.position.set(-2.2, 2.75, 2.2);
    vfx.halberdArc.mesh.rotation.set(0.08, spinAng - 0.6, 0);
    vfx.halberdArc.mat.opacity = arcAlpha;
    vfx.halberdArcInner.mesh.visible = arcAlpha > 0.04;
    vfx.halberdArcInner.mesh.position.set(-2.2, 2.78, 2.2);
    vfx.halberdArcInner.mesh.rotation.set(0.08, spinAng - 0.4, 0);
    vfx.halberdArcInner.mat.opacity = arcAlpha * 0.85;

    if (t >= shearT) {
      animateMarbleDebris(setRefs.marbleDebris, V3(-5.8, 1.4, 1.8), t - shearT);
      triggerImpactBurst(vfx, V3(-5.8, 1.5, 1.8), t - shearT, 0x8656ff, 0.95);
    }

    // Gary crouch-springs off the spinning blade -> vaults 8.0m HIGH cleanly OVER Kael's crown (ZERO overlap/clipping!) -> martial-arts landing crouch!
    if (t < sgVt.a) {
      const prepU = invLerp(sgSw.b - 0.65, sgSw.b, t);
      poseR15Stance(gary, 2.2, 2.2, -Math.PI * 0.5, { crouch: lerp(0.18, 0.46, prepU), torsoPitch: lerp(0.14, 0.34, prepU) });
      setFace(gary, 'hero_battle');
    } else {
      const flipDur = sgVt.dur * 0.66;
      const flipU = clamp(sgVt.lt / flipDur);
      if (flipU < 1.0) {
        // Stay cleanly on duel plane (`Z = 2.2 -> 1.8`) and soar to `Y = 8.65m` cleanly ABOVE Kael's 5.3m crown!
        const gx = lerp(2.2, -6.2, flipU);
        const gz = lerp(2.2, 1.8, flipU);
        const gy = 1.85 + Math.sin(flipU * Math.PI) * 6.80;
        poseR15VaultFlip(gary, gx, gy, gz, -Math.PI * 0.5 - flipU * 0.6, flipU);
        updateSwirlingPetals(vfx, V3(gx, gy + 1.4, gz), t, 0.96, 1.25);
      } else {
        const landDt = sgVt.lt - flipDur;
        const landU = easeOutCubic(clamp(landDt / 0.55));
        poseR15Stance(gary, -6.2, 1.8, 0.82, { crouch: lerp(0.46, 0.08, landU), torsoPitch: lerp(0.32, 0.06, landU) });
        updateSwirlingPetals(vfx, V3(-6.2, 2.2, 1.8), t, 0.78 * (1 - landU * 0.4), 1.35);
        if (landDt < 0.65) {
          const ru = landDt / 0.65;
          vfx.shockGold.mesh.visible = true;
          vfx.shockGold.mesh.position.set(-6.2, 0.14, 1.8);
          vfx.shockGold.mesh.rotation.set(Math.PI * 0.5, 0, 0);
          vfx.shockGold.mesh.scale.setScalar(0.5 + easeOutCubic(ru) * 2.8);
          vfx.shockGold.mat.opacity = 0.72 * (1 - ru);
        }
      }
      setFace(gary, 'hero_calm');
    }
    lights.accent.intensity = 2.1;
    lights.accent.position.set(-2.2, 3.4, 2.2);

    // Wide uncropped open tracking arc strictly IN FRONT of open Guild Doors (`Z <= 14.6`, ZERO oak door blockage!)
    const panU = smooth(clamp(sgVt.u / 0.82));
    camPos.set(lerp(0.8, -2.6, panU), lerp(4.5, 5.4, Math.sin(panU * Math.PI * 0.75)), lerp(14.3, 14.5, panU));
    camTgt.set(lerp(-1.2, -3.2, panU), lerp(3.8, 5.1, Math.sin(panU * Math.PI * 0.75)), 2.0);
    fov = 56;
  }

  // ==========================================================================
  // SCENE 11 — VIOLET STORM-DOME -> 0.55s SILENCE -> CHAMBER -> EXPLOSIVE PALM!
  // ==========================================================================
  else if (activeScene === 11) {
    const sgDome = segU('e4_s11_dome');
    const sgPalm = segU('e4_s11_palm');
    const inSil = t >= dropCounter[0] && t < dropCounter[1];
    const inCounter = t >= dropCounter[1];

    gary.root.visible = true;
    kael.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    placeSpectators(spectators, t, 'shield');

    poseR15Stance(briggs, -6.8, 10.6, 2.6);
    setFace(briggs, 'briggs_stunned');
    poseR15Stance(vance, -2.6, 16.2, Math.PI - 0.15);
    setFace(vance, 'vance_shock');

    if (!inSil && !inCounter) {
      // Kael leaps high & slams a blazing Violet Storm-Dome down across the crimson carpet!
      const slamT = sgDome.a + sgDome.dur * 0.46;
      const leapU = clamp(sgDome.lt / (sgDome.dur * 0.46));
      const ky = t < slamT ? Math.sin(leapU * Math.PI) * 4.2 : 0.0;
      const slamDt = Math.max(0, t - slamT);
      poseR15Stance(kael, -0.4, 2.2, Math.PI * 0.5, { floorY: ky, crouch: t < slamT ? 0.15 : 0.34, torsoPitch: t < slamT ? -0.12 : 0.32 });
      animateKaelCape(chars.kaelCape, t, 3.2, 1.0);
      kael.bones.upperArmR.rotation.set(t < slamT ? -2.4 : -0.95, 0, 0.16);
      kael.bones.lowerArmR.rotation.set(-0.22, 0, 0);
      attachToHand(props.lightning_halberd, kael, 'R', [0, 0, 0], [t < slamT ? -0.5 : 1.05, 0, 0]);
      setFace(kael, 'kael_fierce');

      if (t >= slamT) {
        const du = easeOutCubic(clamp(slamDt / 0.55));
        vfx.stormDome.mesh.visible = true;
        vfx.stormDome.mesh.position.set(-0.4, 0.0, 2.2);
        vfx.stormDome.mesh.scale.setScalar(0.3 + du * 1.05);
        vfx.stormDome.mat.opacity = 0.46;
        for (let i = 0; i < 4; i++) {
          const b = vfx.bolts[i];
          b.mesh.visible = true;
          const a = (i / 4) * Math.PI * 2 + t * 2.5;
          b.mesh.position.set(-0.4 + Math.cos(a) * 2.2, 2.2, 2.2 + Math.sin(a) * 2.2);
          b.mesh.rotation.set(0.3, a, t * 5);
        }
        triggerImpactBurst(vfx, V3(-0.4, 0.6, 2.2), slamDt, 0x8656ff, 1.15);
      }

      poseR15Stance(gary, 4.6, 2.2, -Math.PI * 0.5, { crouch: 0.06 });
      setFace(gary, 'hero_calm');
      lights.accent.intensity = 2.6;
      lights.accent.position.set(-0.4, 3.5, 2.2);

      camPos.set(lerp(5.8, 5.2, sgDome.u), lerp(2.8, 3.2, sgDome.u), lerp(10.6, 9.8, sgDome.u));
      camTgt.set(0.8, 3.2, 2.2);
      fov = 50;
    } else if (inSil) {
      // 0.55s SILENCE DROP — Kael raises his blazing storm halberd HIGH overhead while Gary steps calm into the lightning!
      const silU = clamp((t - dropCounter[0]) / Math.max(0.1, dropCounter[1] - dropCounter[0]));
      poseR15Stance(kael, -2.0, 2.2, Math.PI * 0.5, { crouch: 0.22, torsoPitch: -0.14 * silU });
      animateKaelCape(chars.kaelCape, t, 2.4, 0.8);
      kael.bones.upperArmR.rotation.set(lerp(-1.2, -2.55, silU), 0, 0.18);
      kael.bones.lowerArmR.rotation.set(-0.35, 0, 0);
      attachToHand(props.lightning_halberd, kael, 'R', [0, 0, 0], [lerp(0.6, 0.2, silU), 0, 0]);
      setFace(kael, 'kael_fierce');

      vfx.stormDome.mesh.visible = true;
      vfx.stormDome.mesh.position.set(-2.0, 0.0, 2.2);
      vfx.stormDome.mesh.scale.setScalar(1.38);
      vfx.stormDome.mat.opacity = 0.34;

      const gxSil = lerp(4.6, 4.0, silU);
      poseR15Stride(gary, gxSil, 2.2, -Math.PI * 0.5, silU * Math.PI, { strideLen: 0.52, liftH: 0.16, crouch: 0.10 });
      gary.root.updateMatrixWorld(true);
      gary.bones.weaponMountR.getWorldPosition(_wp);
      updatePalmQi(vfx, _wp, t, 0.42 + silU * 0.30, 0.90);
      setFace(gary, 'hero_glow_eyes');
      lights.warm.intensity = 2.6;
      lights.warm.position.copy(_wp);

      camPos.set(lerp(3.2, 2.1, silU), 3.45, lerp(11.6, 13.6, silU));
      camTgt.set(lerp(2.2, 1.2, silU), 3.40, 2.2);
      fov = 52;
    } else {
      // ======================================================================
      // 4-BEAT ANIME CLIMAX SYNCED TO SYLLABLES (ZERO 5-SECOND STATIC HOLD!):
      //   Beat A (0.00..0.34): "Gary stepped into the lightning," -> real stride in!
      //   Beat B (0.34..0.66): "coiled helical golden qi across his palm—" -> low horse stance + HIP CHAMBER!
      //   Beat C (0.66..0.78): "—and struck ONCE!" -> Kael slams overhead cleave; Gary EXPLODES forward!
      //   Beat D (0.78..1.00): Instant hitstop + flash + HALBERD SNAPS IN TWO + Kael launches back!
      // ======================================================================
      const hitT = sgPalm.a + sgPalm.dur * 0.78;
      const hs = applyHitstop(t, hitT, 0.067);
      const tE = hs.tEff;
      const uE = clamp((tE - sgPalm.a) / Math.max(0.1, sgPalm.dur));

      const stepU = smooth(invLerp(0.0, 0.34, uE));
      const chambU = smooth(invLerp(0.32, 0.64, uE));
      const strikeU = easeInQuart(invLerp(0.64, 0.78, uE));
      const postDt = Math.max(0, t - hitT);
      const shatterOn = postDt >= 0.07;
      const recoilU = easeOutCubic(clamp(postDt / 0.85));

      // --- KAEL: Overhead Storm Charge -> Lightning Cleave Down -> Shatter Recoil Launch! ---
      const kx = -2.10 + strikeU * 0.42 - recoilU * 2.15 + hs.vib * 0.08;
      const ky = recoilU > 0.05 ? Math.sin(clamp(postDt / 0.75) * Math.PI) * 1.45 : (strikeU > 0.05 ? Math.sin(strikeU * Math.PI) * 0.75 : 0.0);
      poseR15Stance(kael, kx, 2.2, Math.PI * 0.5, {
        floorY: ky,
        crouch: lerp(0.18, 0.30, strikeU) * (1 - recoilU),
        torsoPitch: lerp(-0.24, 0.30, strikeU) - recoilU * 0.92,
        torsoYaw: lerp(-0.22, 0.14, strikeU) + recoilU * 0.32,
      });
      animateKaelCape(chars.kaelCape, t, 3.2, 1.0);
      const kArmX = lerp(-2.62, -1.26, strikeU) - recoilU * 0.75;
      kael.bones.upperArmR.rotation.set(kArmX, 0, 0.16);
      kael.bones.lowerArmR.rotation.set(lerp(-0.38, -0.14, strikeU), 0, 0);
      if (!shatterOn) {
        attachToHand(props.lightning_halberd, kael, 'R', [0, 0, 0], [lerp(0.18, Math.PI * 0.5 + 0.08, strikeU), 0, 0]);
        kael.root.updateMatrixWorld(true);
        props.lightning_halberd.updateMatrixWorld(true);
        props.halberdOffHand.getWorldPosition(_wp2);
        solveR15ArmIK(kael, 'L', _wp2);
      } else {
        // Halberd visibly SNAPS IN HALF RIGHT AT THE PALM IMPACT POINT!
        props.halberd_shaft_broken.visible = true;
        props.halberd_blade_broken.visible = true;
        const dtBrk = postDt - 0.07;
        const sPos = ballisticBounce(V3(0.05, 2.85, 2.2), V3(-3.2, 3.6, 2.2), dtBrk, 0.14, 22.0, 0.35, 0.7);
        const bPos = ballisticBounce(V3(0.55, 3.05, 2.2), V3(1.4, 6.2, 4.4), dtBrk, 0.18, 22.0, 0.44, 0.7);
        props.halberd_shaft_broken.position.copy(sPos.pos);
        props.halberd_shaft_broken.rotation.set(0.2, 0.5 + dtBrk * 4.5, Math.PI * 0.5 + dtBrk * 3.0);
        props.halberd_blade_broken.position.copy(bPos.pos);
        props.halberd_blade_broken.rotation.set(dtBrk * 8.0, 0.6 + dtBrk * 3.2, 0.3);
        kael.bones.upperArmL.rotation.set(-1.6, 0, -0.65);
      }
      setFace(kael, t >= hitT ? 'kael_shock' : 'kael_fierce');

      // --- GARY: Step Into Storm -> Low Stance Hip-Chamber -> Explosive Single Golden Palm Thrust! ---
      const gx = lerp(4.00, 2.55, stepU) - strikeU * 1.15 + hs.vib * 0.06;
      if (uE < 0.34) {
        poseR15Stride(gary, gx, 2.2, -Math.PI * 0.5, stepU * Math.PI * 2.2, { strideLen: 0.60, liftH: 0.20, crouch: 0.12 });
      } else {
        poseR15Stance(gary, gx, 2.2, -Math.PI * 0.5, {
          crouch: lerp(0.14, 0.34, chambU) - strikeU * 0.12,
          torsoPitch: lerp(0.06, 0.14, chambU) + strikeU * 0.18,
          torsoYaw: lerp(0.0, -0.62, chambU) + strikeU * 1.08,
          headYaw: lerp(0.0, 0.42, chambU) - strikeU * 0.42,
        });
        // Left guard hand forward during chamber, sweeping back on strike!
        gary.bones.upperArmL.rotation.set(lerp(-1.25, -0.35, strikeU), 0.18, -0.22);
        gary.bones.lowerArmL.rotation.set(-0.32, 0, 0);
        // Right palm pulls ALL THE WAY BACK to hip chamber (+0.52), then EXPLODES straight forward (-1.54)!
        gary.bones.upperArmR.rotation.set(lerp(0.52 * chambU - 0.55 * (1 - chambU), -1.54, strikeU), lerp(-0.28, 0.14, strikeU), lerp(0.32, 0.08, strikeU));
        gary.bones.lowerArmR.rotation.set(lerp(-1.38 * chambU - 0.4 * (1 - chambU), -0.08, strikeU), 0, 0);
      }
      gary.root.updateMatrixWorld(true);
      gary.bones.weaponMountR.getWorldPosition(_wp);
      const qiScale = uE < 0.34 ? (0.45 + stepU * 0.25) : lerp(0.70, 1.18, chambU) + strikeU * 0.25 - recoilU * 0.45;
      updatePalmQi(vfx, _wp, t, Math.max(0.05, qiScale), 0.96 * (1 - recoilU * 0.35));
      setFace(gary, uE >= 0.60 ? 'hero_battle' : 'hero_glow_eyes');

      if (hs.frozen) impactFlash = 1.0;
      if (t >= hitT) {
        triggerImpactBurst(vfx, _wp, postDt, 0xffd048, 1.45);
        const ru = clamp(postDt / 0.65);
        vfx.shockGold.mesh.visible = ru < 1.0;
        vfx.shockGold.mesh.position.copy(_wp);
        vfx.shockGold.mesh.rotation.set(0, Math.PI * 0.5, 0);
        vfx.shockGold.mesh.scale.setScalar(0.6 + easeOutCubic(ru) * 5.6);
        vfx.shockGold.mat.opacity = 0.94 * (1 - ru);
        vfx.shockViolet.mesh.visible = ru < 1.0;
        vfx.shockViolet.mesh.position.copy(_wp);
        vfx.shockViolet.mesh.rotation.set(0, Math.PI * 0.5, 0.4);
        vfx.shockViolet.mesh.scale.setScalar(0.8 + easeOutCubic(ru) * 4.8);
        vfx.shockViolet.mat.opacity = 0.82 * (1 - ru);
        updateSwirlingPetals(vfx, _wp, t, 0.96, 1.35);
      } else {
        // Storm dome crackles around Kael until Gary's single palm SHATTERS it!
        vfx.stormDome.mesh.visible = true;
        vfx.stormDome.mesh.position.set(kx, 0.0, 2.2);
        vfx.stormDome.mesh.scale.setScalar(1.38);
        vfx.stormDome.mat.opacity = 0.32;
        for (let i = 0; i < 3; i++) {
          const b = vfx.bolts[i];
          b.mesh.visible = true;
          const a = (i / 3) * Math.PI * 2 + t * 3.8;
          b.mesh.position.set(kx + Math.cos(a) * 1.4, 3.6 + Math.sin(t * 14 + i) * 0.3, 2.2 + Math.sin(a) * 1.4);
          b.mesh.rotation.set(0.4, a, t * 7);
        }
        updateSwirlingPetals(vfx, _wp, t, 0.55 + chambU * 0.4, 0.9);
      }
      lights.warm.intensity = 2.6 + chambU * 0.9;
      lights.warm.position.copy(_wp);

      // Dynamic heroic tracking camera: seamless glide from 0.55s silence -> step-in -> hip-chamber -> punch-whip on impact -> wide shatter!
      const shake = (postDt > 0 && postDt < 0.35) ? Math.sin(postDt * 85) * 0.22 * (1 - postDt / 0.35) : 0;
      camPos.set(lerp(2.1, 0.5, stepU) - strikeU * 0.45 + shake, lerp(3.45, 3.65, chambU), lerp(13.6, 12.6, chambU) + recoilU * 1.8);
      camTgt.set(lerp(1.2, 0.25, stepU) - recoilU * 0.75, 3.35, 2.2);
      fov = 52;
    }
  }

  // ==========================================================================
  // SCENE 12 — HALBERD SHATTERS & KAEL SKIDS STRAIGHT TO VANCE'S SHOES!
  // ==========================================================================
  else if (activeScene === 12) {
    const s = scU(12);
    gary.root.visible = true;
    kael.root.visible = true;
    vance.root.visible = true;
    briggs.root.visible = true;
    placeSpectators(spectators, t, 'shock');

    poseR15Stance(gary, 1.2, 2.2, 0.0, { crouch: 0.08, torsoPitch: 0.08 });
    setFace(gary, 'hero_calm');
    poseR15Stance(briggs, -6.2, 8.8, 1.8);
    setFace(briggs, 'briggs_stunned');

    // Halberd Rune Collar SHATTERS -> snapped blade head & broken shaft fly ballistically across marble!
    props.halberd_blade_broken.visible = true;
    const blB = ballisticBounce(V3(0.4, 2.8, 2.6), V3(1.8, 6.2, 6.8), s.lt, 0.18, 22.0, 0.44, 0.72);
    props.halberd_blade_broken.position.copy(blB.pos);
    props.halberd_blade_broken.rotation.set(s.lt * (blB.grounded ? 0 : 7.2), 0.6 + s.lt * 2.5, 0.3);

    props.halberd_shaft_broken.visible = true;
    const shB = ballisticBounce(V3(-0.6, 2.4, 2.4), V3(-2.6, 4.4, 5.2), s.lt, 0.14, 22.0, 0.36, 0.78);
    props.halberd_shaft_broken.position.copy(shB.pos);
    props.halberd_shaft_broken.rotation.set(0.2, 1.1 + s.lt * 2.1, Math.PI * 0.5);

    // Kael blasted backward skidding cleanly along crimson carpet — stopping strictly 1.8m BEFORE Vance's shoes!
    const kB = ballisticBounce(V3(-0.2, 1.2, 2.4), V3(0.1, 4.6, 11.2), s.lt, 0.0, 22.0, 0.28, 0.88);
    const kzClamped = Math.min(11.65, kB.pos.z);
    poseR15SkidFall(kael, kB.pos.x, kB.pos.y, kzClamped, Math.PI, clamp(s.lt / 0.9), { leanBack: -1.16 });
    animateKaelCape(chars.kaelCape, t, 1.8, 0.4);
    setFace(kael, 'kael_strain');

    // Vance stands at `(0.0, 0, +13.6)` staggering backward in absolute horror as Kael stops at his shoes!
    const vStag = easeOutCubic(invLerp(0.45, 0.92, s.u));
    poseR15Stance(vance, 0.0, 13.6 + vStag * 0.45, Math.PI, { crouch: 0.16 * vStag, torsoPitch: -0.22 * vStag, headPitch: 0.24 * vStag });
    vance.bones.upperArmL.rotation.set(-0.95 * vStag, 0, -0.55 * vStag);
    vance.bones.upperArmR.rotation.set(-0.95 * vStag, 0, 0.55 * vStag);
    setFace(vance, 'vance_terror');

    if (s.lt < 0.8) triggerImpactBurst(vfx, V3(0.4, 2.8, 2.6), s.lt, 0xffd048, 1.15);

    // Smooth open front-side skid pan tracking Kael straight to Vance's horrified face!
    camPos.set(lerp(6.4, 5.0, smooth(s.u)), lerp(3.2, 2.9, smooth(s.u)), lerp(5.4, 12.6, smooth(s.u)));
    camTgt.set(0.0, lerp(2.2, 2.6, smooth(s.u)), lerp(5.2, 12.6, smooth(s.u)));
    fov = 49;
  }

  // ==========================================================================
  // SCENE 13 — VANCE ON HIS KNEES & HUMBLED BRIGGS GRINS BESIDE GARY!
  // ==========================================================================
  else if (activeScene === 13) {
    const s = scU(13);
    gary.root.visible = true;
    briggs.root.visible = true;
    vance.root.visible = true;
    kael.root.visible = true;
    placeSpectators(spectators, t, 'shock');

    props.halberd_blade_broken.visible = true;
    props.halberd_blade_broken.position.set(1.8, 0.18, 9.8);
    props.halberd_blade_broken.rotation.set(0, 0.9, 0.25);

    poseR15Kneel(vance, 0.2, 12.8, Math.PI, 0.0, { tremble: Math.sin(t * 28) * 0.035, torsoPitch: 0.36, headPitch: 0.18 });
    setFace(vance, 'vance_terror');
    poseR15SkidFall(kael, -1.8, 0.0, 10.6, Math.PI, 1.0, { leanBack: -0.95, armFlail: 0.2 });
    setFace(kael, 'kael_strain');

    // Heroic victorious pair beneath the spinning 5-petal golden seal: Gary calm + bruised Briggs grinning & nodding proudly!
    poseR15Stance(gary, 0.5, 1.6, 0.0, { crouch: 0.04, breath: Math.sin(t * 1.8) });
    setFace(gary, 'hero_calm');
    const nod = Math.sin(s.u * Math.PI) * 0.14;
    poseR15Stance(briggs, -1.9, 2.1, -0.18 + nod * 0.6, { crouch: 0.06, torsoYaw: 0.15 + nod, headPitch: nod * 0.8, breath: Math.sin(t * 2.2) });
    briggs.bones.upperArmR.rotation.set(-0.55 - nod * 1.2, 0, 0.25);
    briggs.bones.lowerArmR.rotation.set(-0.75, 0, 0);
    setFace(briggs, 'briggs_proud');

    updateSwirlingPetals(vfx, V3(0, 3.2, -2.5), t, 0.85, 1.6);

    camPos.set(lerp(3.8, 1.8, smooth(s.u)), lerp(3.2, 3.4, smooth(s.u)), lerp(8.8, 8.2, smooth(s.u)));
    camTgt.set(-0.5, 3.4, -0.6);
    fov = 49;
  }

  // ==========================================================================
  // SCENE 14 — CHAIRMAN ON THE UPPER BALCONY CLOSING MATCHING 5-PETAL DOSSIER!
  // ==========================================================================
  else if (activeScene === 14) {
    const s = scU(14);
    const sgHeir = segU('e4_s14_heir');
    chairman.root.visible = true;
    gary.root.visible = true;
    poseR15Stance(gary, 0.5, 1.6, 0.0);
    setFace(gary, 'hero_calm');

    // Tall white-coated Association Chairman stands on royal balcony (`Y = 6.20m, Z = -12.6`) physically holding & closing the 5-petal dossier!
    const lowerU = easeOutCubic(invLerp(0.60, 0.96, sgHeir.u));
    poseR15Stance(chairman, 0.0, -12.6, 0.0, {
      floorY: BALCONY_DECK_Y,
      crouch: 0.04,
      torsoYaw: lerp(-0.14, 0.06, lowerU),
      headPitch: lerp(0.10, 0.24, lowerU),
      headYaw: lerp(0.12, -0.08, lowerU),
      breath: Math.sin(t * 1.8),
    });
    chairman.bones.upperArmR.rotation.set(lerp(-1.26, -0.58, lowerU), -0.12, 0.22);
    chairman.bones.lowerArmR.rotation.set(lerp(-0.62, -0.35, lowerU), 0, 0);
    // Attach glowing Association Archive Tablet directly into Chairman's RIGHT HAND so it visibly lowers/closes with his arm!
    chairman.root.updateMatrixWorld(true);
    chairman.bones.weaponMountR.getWorldPosition(_wp);
    props.archive_tablet.visible = true;
    props.archive_tablet.position.set(_wp.x - 0.12, _wp.y + 0.18, _wp.z + 0.24);
    props.archive_tablet.rotation.set(-0.14 - lowerU * 0.55, 0.36, 0.0);
    setFace(chairman, 'chairman_cold');

    lights.warm.intensity = 1.6;
    lights.warm.position.set(0.8, BALCONY_DECK_Y + 3.4, -9.8);

    // Crisp front-3/4 balcony shot framing BOTH Chairman's full head/eyes & the ENTIRE glowing 5-petal tablet!
    camPos.set(lerp(2.9, 2.3, smooth(s.u)), lerp(BALCONY_DECK_Y + 3.65, BALCONY_DECK_Y + 3.55, smooth(s.u)), lerp(-5.5, -6.1, smooth(s.u)));
    camTgt.set(0.20, BALCONY_DECK_Y + 3.45, -12.1);
    fov = 48;
  }

  // ==========================================================================
  // SCENE 15 — 0.50s SILENCE DROP -> MIDNIGHT 00:00 CAPSULE AUTO-OPENS!
  // ==========================================================================
  else if (activeScene === 15) {
    const inSil = t < dropCapsule[1];
    const sgMid = segU('e4_s15_midnight');
    if (inSil) {
      blackFade = 1.0;
    } else {
      blackFade = Math.max(0, 1 - sgMid.lt / 0.25);
    }

    props.game_capsule.visible = true;
    props.game_capsule.position.set(0.0, 0.0, -0.5);
    props.game_capsule.rotation.set(0, 0.25, 0);

    // Hydraulic canopy pops open BY ITSELF!
    const openU = easeOutCubic(clamp((t - dropCapsule[1]) / 1.8));
    if (props.capsuleLid) props.capsuleLid.rotation.set(0, 0, -1.28 * openU);

    if (openU > 0.35) {
      setRefs.holoBeam.visible = true;
      setRefs.holoBeam.position.set(0.0, 3.45, -0.5);
      setRefs.holoBeamMat.opacity = (0.28 + 0.10 * Math.sin(t * 28)) * invLerp(0.35, 0.85, openU);
    }
    lights.cold.color.setHex(0x3ce4ff);
    lights.cold.intensity = 1.2 + openU * 2.2;
    lights.cold.position.set(0.0, 2.8, -0.5);
    lights.accent.color.setHex(0xff3444);
    lights.accent.intensity = 0.85;
    lights.accent.position.set(3.3, 5.2, -5.8);

    camPos.set(lerp(4.0, 2.9, sgMid.u), lerp(3.45, 3.35, sgMid.u), lerp(6.8, 5.4, sgMid.u));
    camTgt.set(0.75, 2.95, -1.6);
    fov = 48;
  }

  // ==========================================================================
  // SCENE 16 — MASTER TOM HOLOGRAM WARNING & GARY'S GOLDEN EYE CLIFFHANGER!
  // ==========================================================================
  else {
    const sgTom = segU('e4_s16_tom');
    const cutToGary = sgTom.u >= 0.72;

    props.game_capsule.visible = true;
    props.game_capsule.position.set(0.0, 0.0, -0.5);
    props.game_capsule.rotation.set(0, 0.25, 0);
    if (props.capsuleLid) props.capsuleLid.rotation.set(0, 0, -1.28);

    // Master Tom holographic sage hovers inside a crisp translucent cyan beam (subtle 0.12 opacity so face reads razor sharp!)
    setRefs.holoBeam.visible = true;
    setRefs.holoBeam.position.set(0.0, 3.45, -0.5);
    setRefs.holoBeamMat.opacity = 0.12 + 0.04 * Math.sin(t * 36);

    tomHolo.root.visible = true;
    poseR15Stance(tomHolo, 0.0, -0.5, 0.22, { floorY: 1.15 + 0.08 * Math.sin(t * 3.0), crouch: 0.04, torsoPitch: 0.08 });
    tomHolo.bones.upperArmR.rotation.set(-0.92, 0.15, 0.18);
    tomHolo.bones.lowerArmR.rotation.set(-0.45, 0, 0);
    setFace(tomHolo, 'tom_urgent');

    gary.root.visible = true;
    // Positioned cleanly at X=3.85 so Gary NEVER peeks into the right edge of Master Tom's hologram shot!
    poseR15Stance(gary, 3.85, 2.8, -0.42, { crouch: 0.04, headYaw: 0.26, breath: Math.sin(t * 2.0) });
    setFace(gary, 'hero_glow_eyes');

    lights.cold.color.setHex(0x3ce4ff);
    lights.cold.intensity = 2.0;
    lights.cold.position.set(0.0, 3.6, -0.5);
    lights.warm.color.setHex(0xffc23c);
    lights.warm.intensity = cutToGary ? 2.4 : 0.8;
    lights.warm.position.set(3.45, 4.6, 3.8);

    if (!cutToGary) {
      const u1 = sgTom.u / 0.72;
      camPos.set(lerp(2.35, 1.85, u1), lerp(4.45, 4.55, u1), lerp(5.15, 4.50, u1));
      camTgt.set(0.0, 4.82, -0.5);
      fov = 45;
    } else {
      // Iconic final punch-in onto Gary's blazing Mount Hua golden eyes (clean head & shoulders!)
      const u2 = (sgTom.u - 0.72) / 0.28;
      camPos.set(lerp(2.40, 2.67, u2), lerp(4.35, 4.44, u2), lerp(6.45, 5.85, u2));
      camTgt.set(3.85, 4.45, 2.8);
      fov = 44;
      if (u2 > 0.88) blackFade = invLerp(0.88, 1.0, u2);
    }
  }

  // Enforce clean pillar clearance in Guild Hall!
  if (activeScene <= 14) {
    keepCameraClearOfPillars(camPos, camTgt, setRefs.pillars);
  }
  camera.position.copy(camPos);
  camera.fov = fov;
  camera.lookAt(camTgt);
  camera.updateProjectionMatrix();

  return { sceneIdx: activeScene, blackFade, impactFlash, fov };
}
