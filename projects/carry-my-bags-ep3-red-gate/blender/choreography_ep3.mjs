// ============================================================================
// Part 3 v2 Single Authoritative 60 FPS Choreography Engine (`choreography_ep3.mjs`)
// ============================================================================
// Completely replaces the conflicting 3-layer stack (`scene.js` + `direct.mjs` +
// `duel.mjs` + `applyEp3Upgrades`) with ONE clean 16-scene director built on:
//   - 5x 15-joint R15 articulated human rigs (elbows, knees, wrists, ankles, waist)
//   - Articulated 215-node Goblin King (elbows, knees, jaw, 3-segment cape, cracks)
//   - All 5 rebuilt weapons with exact `(0,0,0)` grip sockets & `scale=(1,1,1)` lock
//   - Real easeIn strikes + 3-5f hitstop + exact spatial contact + ballistic physics
//   - Cycles-fast shader-driven Qi VFX & exact `vo-words.json` audio cue sync
// ============================================================================
import * as T from 'three';
import {
  V3, clamp, lerp, invLerp, smooth,
  easeInCubic, easeInQuart, easeOutCubic, easeOutBack,
  applyHitstop, ballisticBounce, alignAxisToDir,
  solveR15ArmIK, poseR15Stride, poseR15Stance, poseR15Kneel, poseR15LowSlide,
  updateBowVString, IMPACT_PILLAR, keepCameraClearOfPillars,
} from './combat_physics.mjs';
import { resetAllQiVFX, triggerImpactBurst } from './vfx_qi.mjs';

const _vA = new T.Vector3();
const _vB = new T.Vector3();
const _vC = new T.Vector3();
const _qA = new T.Quaternion();

/** Mount a prop cleanly inside a rig's WeaponMount socket (zero drift!). */
function mountTo(prop, parent, pos = [0, 0, 0], rot = [0, 0, 0], vis = true) {
  if (!prop) return;
  if (parent && prop.parent !== parent) parent.add(prop);
  prop.visible = vis;
  prop.position.set(pos[0], pos[1], pos[2]);
  prop.rotation.set(rot[0], rot[1], rot[2]);
  prop.scale.set(1, 1, 1);
}

/** Place a prop in world space (parented to scene) cleanly. */
function placeWorld(prop, scene, pos, rot = [0, 0, 0], vis = true) {
  if (!prop) return;
  if (prop.parent !== scene) scene.add(prop);
  prop.visible = vis;
  prop.position.copy(pos);
  prop.rotation.set(rot[0], rot[1], rot[2]);
  prop.scale.set(1, 1, 1);
}

/** Smoothly animate a glowing slash crescent ribbon locked to a strike center & orientation. */
function showSlashArc(arcObj, center, rotEuler, scale, dt, dur = 0.24, colHex = null) {
  if (!arcObj || dt < 0 || dt > dur) return;
  const u = dt / dur;
  arcObj.mesh.visible = true;
  arcObj.mesh.position.copy(center);
  arcObj.mesh.rotation.set(rotEuler[0], rotEuler[1] + u * 0.65, rotEuler[2]);
  arcObj.mesh.scale.setScalar(scale * (0.82 + easeOutCubic(u) * 0.36));
  if (colHex !== null) arcObj.mat.color.setHex(colHex);
  arcObj.mat.opacity = Math.max(0, 0.96 * Math.sin(u * Math.PI) ** 0.55 * (1 - u * 0.45));
}

/** Place billowing soft smoke/dust/steam clouds around `origin`. */
function showSmokeRing(vfx, origin, dt, dur, radius, maxScale, colorHex, count = 8, startIdx = 0) {
  if (dt < 0 || dt > dur) return;
  const u = dt / dur;
  for (let i = 0; i < count && startIdx + i < vfx.smokeClouds.length; i++) {
    const c = vfx.smokeClouds[startIdx + i];
    const ang = (i / count) * Math.PI * 2 + u * 0.6;
    const spread = easeOutCubic(u) * radius;
    c.mesh.visible = true;
    c.mesh.position.set(
      origin.x + Math.cos(ang) * spread,
      origin.y + (0.4 + (i % 3) * 0.45) + u * (radius * 0.55),
      origin.z + Math.sin(ang) * spread,
    );
    c.mesh.rotation.set(u * 1.4 + i, ang, u * 0.9);
    c.mesh.scale.setScalar(maxScale * (0.35 + easeOutCubic(u) * 0.95));
    c.mat.color.setHex(colorHex);
    c.mat.opacity = Math.max(0, 0.62 * Math.sin(u * Math.PI) ** 0.7);
  }
}

/** Show scattering basalt rock shards with real gravity bounce! */
function showDebrisBurst(shards, origin, dt, dur = 1.6, power = 1.0) {
  if (!shards) return;
  for (let i = 0; i < shards.length; i++) {
    const sh = shards[i];
    if (dt < 0 || dt > dur) { sh.visible = false; continue; }
    sh.visible = true;
    const { ang, spd, vy } = sh.userData;
    const b = ballisticBounce(
      origin,
      V3(Math.cos(ang) * spd * power, vy * power, Math.sin(ang) * spd * power),
      dt, 0.22, 22.0, 0.36, 0.85,
    );
    sh.position.copy(b.pos);
    sh.rotation.set(dt * 7.5 + i, dt * 5.2, dt * 6.8 + i * 0.5);
  }
}

/** Update the Helical Golden Mount Hua Palm Qi Vortex at `worldPos`. */
function showPalmQi(vfx, worldPos, t, scale = 1.0, opacity = 1.0) {
  const pq = vfx.palmQi;
  pq.group.visible = opacity > 0.02;
  if (!pq.group.visible) return;
  pq.group.position.copy(worldPos);
  pq.group.scale.setScalar(scale);
  pq.orb.scale.setScalar(0.92 + 0.14 * Math.sin(t * 14));
  pq.rib1.rotation.y = t * 5.8;
  pq.rib2.rotation.y = -t * 4.6;
  pq.shell.rotation.y = t * 3.2;
  pq.mOrb.opacity = 0.96 * opacity;
  pq.mRib1.opacity = 0.92 * opacity;
  pq.mRib2.opacity = 0.86 * opacity;
  pq.mShell.opacity = 0.78 * opacity;
  for (let i = 0; i < pq.orbPetals.length; i++) {
    const a = t * 3.4 + (i / pq.orbPetals.length) * Math.PI * 2;
    const h = ((t * 0.9 + i * 0.13) % 1.0);
    const r = 0.28 + 0.34 * Math.sin(h * Math.PI);
    pq.orbPetals[i].position.set(Math.cos(a) * r, h * 1.15, Math.sin(a) * r);
    pq.orbPetals[i].rotation.set(t * 4 + i, a, t * 3);
  }
}

/**
 * Evaluate exact 60fps frame `t` for the ENTIRE 177s Part 3 episode.
 * Returns { impactFlash, blackFade, fov, camTarget, hitDebug } for exporter & audit gate!
 */
export function evaluateEp3Frame(ctx, t, f) {
  const { scene, camera, sets, setRefs, chars, gk, props, bowRefs, vfx, lights, cues } = ctx;
  const { gary, briggs, tank, rogue, archer } = chars;

  // 1. Clean deterministic reset of every set, rig, prop, VFX & light!
  sets[1].visible = false;
  sets[2].visible = false;
  sets[3].visible = false;
  for (const r of [gary, briggs, tank, rogue, archer]) {
    r.root.visible = false;
    r.resetPose();
    r._curFace = 'hero_calm';
  }
  gk.root.visible = false;
  for (const p of Object.values(props)) if (p) p.visible = false;
  for (const ar of props.flightArrows) ar.visible = false;
  for (const sh of (setRefs.arenaShards || [])) sh.visible = false;
  resetAllQiVFX(vfx);

  // Briggs pauldron default: intact before 102.68s, genuinely crushed/charred after!
  const briggsDented = t >= 102.68;
  if (chars.briggsPauldronIntact) chars.briggsPauldronIntact.visible = !briggsDented;
  if (chars.briggsPauldronDented) chars.briggsPauldronDented.visible = briggsDented;

  // Reset shield halves flush (ZERO pre-split gap!)
  if (props.shieldHalfL) { props.shieldHalfL.position.set(0, 0, 0); props.shieldHalfL.rotation.set(0, 0, 0); }
  if (props.shieldHalfR) { props.shieldHalfR.position.set(0, 0, 0); props.shieldHalfR.rotation.set(0, 0, 0); }

  // Default arena state
  setRefs.impactCrater.visible = t >= 53.00 && t < 166.0;
  setRefs.impactPillarIntact.visible = t < 104.08;
  setRefs.impactPillarCracked.visible = t >= 104.08;
  setRefs.gateArchIntact.visible = t < 159.35;
  setRefs.gateArchShattered.visible = t >= 159.35;
  setRefs.sunriseRays.visible = t >= 159.35;
  setRefs.redWarningPanel.mesh.visible = false;
  setRefs.plumPetals.visible = false;
  setRefs.arenaPortal.mesh.visible = false;
  setRefs.gateSealedSlab.visible = t >= 13.50 && t < 166.0;
  for (const fm of setRefs.magmaFissures) fm.visible = false;

  // Default dramatic lighting (dark obsidian dungeon -> updated per scene!)
  scene.background.setHex(0x090b12);
  lights.hemi.color.setHex(0x3a4868);
  lights.hemi.intensity = 0.72;
  lights.key.color.setHex(0xffdfc2);
  lights.key.intensity = 1.65;
  lights.key.position.set(14, 24, 16);
  lights.rim.color.setHex(0x62b4ff);
  lights.rim.intensity = 1.45;
  lights.rim.position.set(-14, 18, -18);
  lights.warm.color.setHex(0xff7224);
  lights.warm.intensity = 0.0;
  lights.warm.position.set(0, 3, 0);
  lights.cold.color.setHex(0x32d4ff);
  lights.cold.intensity = 0.0;
  lights.cold.position.set(0, 4, 0);
  lights.accent.color.setHex(0xff3848);
  lights.accent.intensity = 0.0;
  lights.accent.position.set(0, 5, 0);

  let impactFlash = 0; // 0 = off, 1 = B&W high-contrast, 2 = inverted manga hit frame
  let blackFade = 0;
  let fov = 52;
  const camPos = V3(0, 4.2, 14);
  const camTarget = V3(0, 2.8, 0);

  // Utility: dynamic world positions for talking nod / subtle breathing
  const breath = (ph = 0) => Math.sin(t * 2.5 + ph) * 0.032;

  // ==========================================================================
  // SCENE 01 (0.0 – 10.0s): C-RANK GATE PLAZA — V-FORMATION MARCH & BRIGGS QUOTE
  // ==========================================================================
  if (t < 10.0) {
    sets[1].visible = true;
    scene.background.setHex(0x0c1322);
    lights.rim.color.setHex(0x38c8ff);
    lights.rim.intensity = 2.1;
    lights.cold.color.setHex(0x36c8ff);
    lights.cold.intensity = 3.2;
    lights.cold.position.set(0, 5.1, -6.5);

    briggs.root.visible = tank.root.visible = rogue.root.visible = archer.root.visible = true;
    briggs._curFace = 'briggs_swagger';
    tank._curFace = 'tank_grit';
    rogue._curFace = 'rogue_smirk';
    archer._curFace = 'archer_focus';

    if (t < 5.0) {
      // Shot 01A: Clean V-formation stride with >= 2.2m clearance (ZERO shield/sword clipping!)
      const u = clamp(t / 4.2);
      const walkPhase = t * 5.2;
      const zLead = lerp(6.8, 1.4, smooth(u));
      // Smooth 0.8s weight-shifted heel pivot turn at 4.2..5.0s (ZERO 1-frame 162° snap!)
      const turnU = smooth(invLerp(4.2, 5.0, t));
      const bYaw = lerp(Math.PI, 0.22, turnU);

      if (t < 4.2) {
        poseR15Stride(briggs, 0.0, zLead, Math.PI, walkPhase, { strideLen: 0.65, leanFwd: 0.12 });
      } else {
        poseR15Stance(briggs, 0.0, zLead, bYaw, { crouch: 0.08 + 0.06 * Math.sin(turnU * Math.PI), torsoYaw: lerp(-0.18, 0.12, turnU) });
      }
      poseR15Stride(tank, -2.55, zLead - 0.6, Math.PI - 0.06, walkPhase + 1.1, { strideLen: 0.56, leanFwd: 0.10 });
      poseR15Stride(rogue, 2.45, zLead + 0.3, Math.PI + 0.08, walkPhase + 2.3, { strideLen: 0.68, leanFwd: 0.16 });
      poseR15Stride(archer, 4.15, zLead + 2.1, Math.PI + 0.12, walkPhase + 3.4, { strideLen: 0.62, leanFwd: 0.10 });

      // Weapons cleanly gripped in WeaponMounts!
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [-0.45, 0, 0]);
      mountTo(props.tower_shield, tank.bones.weaponMountL, [0, 0.1, 0], [0, Math.PI * 0.5, 0]);
      mountTo(props.rogue_dagger_L, rogue.bones.weaponMountL, [0, 0, 0], [Math.PI, 0, 0]);
      mountTo(props.rogue_dagger_R, rogue.bones.weaponMountR, [0, 0, 0], [0, 0, 0]);
      mountTo(props.ranger_bow, archer.bones.weaponMountL, [0, 0, 0], [0.22, 0, 0]);
      updateBowVString(bowRefs, 0.0, false);

      camPos.set(lerp(-3.2, -1.8, u), lerp(3.4, 3.6, u), lerp(12.6, 8.6, u));
      camTarget.set(0.3, 3.3, zLead - 2.6);
      fov = 52;
    } else {
      // Shot 01B (5.0..10.0s): Unobstructed Briggs Close-Up with live micro-acting + sword swagger!
      const dt = t - 5.0;
      const talk = (t >= 6.1 && t <= 9.6) ? 1.0 : 0.0;
      const headNod = talk ? 0.065 * Math.sin(t * 11.5) : 0.025 * Math.sin(t * 2.2);
      const headTilt = 0.06 * Math.sin(t * 1.9 + 0.5);
      poseR15Stance(briggs, 0.0, 1.4, 0.18, {
        crouch: 0.06 + breath(0),
        torsoPitch: 0.04 + 0.03 * Math.sin(t * 2.4),
        torsoYaw: -0.14 + 0.08 * Math.sin(t * 1.7),
        headPitch: -0.04 + headNod,
        headYaw: 0.12 - 0.06 * Math.sin(t * 1.5),
      });
      briggs.bones.head.rotation.z = headTilt;
      // Confident dynamic hand gesture while delivering quote (zero frozen body!)
      briggs.bones.upperArmR.rotation.set(-0.52 + 0.12 * talk * Math.sin(t * 6.5), 0.16, 0.22);
      briggs.bones.lowerArmR.rotation.set(-0.78 - 0.14 * talk * Math.sin(t * 6.5), 0, 0);
      briggs.bones.upperArmL.rotation.set(-0.18, 0, -0.24 - 0.05 * Math.sin(t * 2.1));
      briggs.bones.lowerArmL.rotation.set(-0.38, 0, 0);
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [-0.92, 0.12, 0]);

      // Squad stands cleanly BEHIND Briggs (never blocking left/right frame edges!)
      poseR15Stance(tank, -3.6, -2.6, 0.35, { crouch: 0.08 + breath(1.1) });
      poseR15Stance(rogue, 3.6, -2.2, -0.35, { crouch: 0.10 + breath(2.2) });
      poseR15Stance(archer, 5.2, -3.4, -0.45, { crouch: 0.06 + breath(3.3) });
      mountTo(props.tower_shield, tank.bones.weaponMountL, [0, 0.1, 0], [0, Math.PI * 0.5, 0]);
      mountTo(props.rogue_dagger_L, rogue.bones.weaponMountL, [0, 0, 0], [Math.PI, 0, 0]);
      mountTo(props.rogue_dagger_R, rogue.bones.weaponMountR, [0, 0, 0], [0, 0, 0]);
      mountTo(props.ranger_bow, archer.bones.weaponMountL, [0, 0, 0], [0.22, 0, 0]);
      updateBowVString(bowRefs, 0.0, false);

      camPos.set(0.35 + Math.sin(dt * 0.6) * 0.22, 4.15, 6.2 - dt * 0.16);
      camTarget.set(0.0, 4.15, 1.4);
      fov = 42;
    }
  }

  // ==========================================================================
  // SCENE 02 (10.0 – 21.0s): OBSIDIAN BOOT STOMP -> PORTAL BLUE->RED->SHUT -> SCANNER
  // ==========================================================================
  else if (t < 21.0) {
    sets[2].visible = true;
    briggs.root.visible = tank.root.visible = rogue.root.visible = archer.root.visible = true;
    const redFlip = smooth(invLerp(11.1, 12.6, t));
    const shutU = smooth(invLerp(12.6, 13.5, t));

    // Portal transitions smoothly Blue -> Violent Crimson -> Iris-Collapses SHUT!
    const pCol = new T.Color(0x36c8ff).lerp(new T.Color(0xff182e), redFlip);
    setRefs.arenaPortal.mat.color.copy(pCol);
    setRefs.arenaPortal.mesh.visible = t < 13.52;
    setRefs.arenaPortal.mesh.scale.setScalar(Math.max(0.01, 1.0 - easeInCubic(shutU)));
    setRefs.arenaPortal.mat.opacity = 0.95 * (1.0 - shutU * 0.85);
    setRefs.gateSealedSlab.visible = t >= 13.40;

    scene.background.setHex(t < 11.4 ? 0x0b101e : 0x16090e);
    lights.accent.color.copy(pCol);
    lights.accent.intensity = t < 13.5 ? 4.2 : 2.6 + 0.9 * Math.sin(t * 9.0);
    lights.accent.position.set(0, 5.1, 19.5);

    if (t < 11.4) {
      // Cut 02A-1 (10.0..11.4s): Low-angle boot stomp onto smoking black obsidian!
      const u = clamp((t - 10.0) / 1.4);
      poseR15Stride(briggs, 0.0, lerp(16.2, 13.8, u), Math.PI, u * 3.8, { strideLen: 0.72, liftH: 0.34 });
      poseR15Stride(tank, -2.4, lerp(16.6, 14.4, u), Math.PI, u * 3.8 + 1.0, { strideLen: 0.62 });
      poseR15Stride(rogue, 2.3, lerp(16.4, 14.2, u), Math.PI, u * 3.8 + 2.0, { strideLen: 0.70 });
      poseR15Stride(archer, 4.0, lerp(17.2, 15.0, u), Math.PI, u * 3.8 + 3.0, { strideLen: 0.62 });
      if (t >= 10.45) showSmokeRing(vfx, V3(0, 0.1, 14.6), t - 10.45, 0.9, 1.4, 0.55, 0x302a2e, 6);
      camPos.set(-2.6, 1.15, 11.6);
      camTarget.set(0.0, 0.85, 14.5);
      fov = 48;
    } else if (t < 14.6) {
      // Cut 02A-2 (11.4..14.6s): Whip-pan behind squad to Portal flipping Blue->Crimson & SLAMMING SHUT!
      const turnU = smooth(invLerp(11.4, 12.2, t));
      const shock = smooth(invLerp(12.2, 13.5, t));
      const yaw = lerp(Math.PI, 0.0, turnU); // Turn around facing +Z portal!
      poseR15Stance(briggs, 0.0, 13.4, yaw, { crouch: 0.12 + shock * 0.14, torsoPitch: -0.08 * shock });
      poseR15Stance(tank, -2.6, 14.0, yaw + 0.18, { crouch: 0.16 + shock * 0.10 });
      poseR15Stance(rogue, 2.5, 13.8, yaw - 0.18, { crouch: 0.20 + shock * 0.12 });
      poseR15Stance(archer, 4.2, 14.6, yaw - 0.25, { crouch: 0.14 + shock * 0.10 });
      briggs._curFace = 'briggs_shock';
      tank._curFace = 'tank_panic';
      rogue._curFace = 'rogue_panic';
      archer._curFace = 'archer_panic';
      if (t >= 13.40 && t < 13.95) {
        triggerImpactBurst(vfx, V3(0, 5.1, 20.5), t - 13.40, camPos, 0xff2a44, 1.8, 0.45);
        showSmokeRing(vfx, V3(0, 4.2, 20.2), t - 13.40, 1.1, 4.8, 1.4, 0x3c141c, 8);
      }
      const shake = (t >= 13.4 && t < 13.8) ? Math.sin(t * 72) * 0.22 * (1 - (t - 13.4) / 0.4) : 0;
      camPos.set(-3.2 + shake, 3.6 + shake * 0.5, 8.8);
      camTarget.set(0.0, 4.8, 21.0);
      fov = 54;
    } else {
      // Shot 02B (14.6..21.0s): Squad whips back toward arena drawing weapons; compact red holo off-axis!
      const dt = t - 14.6;
      const drawU = smooth(invLerp(0.0, 1.4, dt));
      const stanceWobble = Math.sin(t * 3.8) * 0.04;
      poseR15Stance(briggs, -0.4, 11.4, Math.PI + 0.15, { crouch: 0.22 + breath(0), torsoYaw: -0.22 * drawU, headYaw: 0.18 });
      briggs.bones.upperArmR.rotation.set(-0.95 * drawU, -0.15, 0.25);
      briggs.bones.lowerArmR.rotation.set(-0.62 * drawU, 0, 0);
      briggs.bones.upperArmL.rotation.set(-0.55 * drawU, 0.22, -0.25);
      briggs.bones.lowerArmL.rotation.set(-0.58 * drawU, 0, 0);

      poseR15Stance(tank, -3.1, 10.6, Math.PI - 0.12, { crouch: 0.28 + breath(1) });
      tank.bones.upperArmL.rotation.set(-1.18 * drawU, 0.32, -0.15);
      tank.bones.lowerArmL.rotation.set(-0.68 * drawU, 0, 0);

      poseR15Stance(rogue, 2.2, 10.8, Math.PI + 0.20, { crouch: 0.34 + breath(2) });
      rogue.bones.upperArmL.rotation.set(-0.78 * drawU, 0, -0.35);
      rogue.bones.lowerArmL.rotation.set(-0.85 * drawU, 0, 0);
      rogue.bones.upperArmR.rotation.set(-0.88 * drawU, 0, 0.35);
      rogue.bones.lowerArmR.rotation.set(-0.75 * drawU, 0, 0);

      poseR15Stance(archer, 4.0, 12.0, Math.PI + 0.26, { crouch: 0.18 + breath(3) });
      archer.bones.upperArmL.rotation.set(-0.95 * drawU, 0.25, -0.12);
      archer.bones.lowerArmL.rotation.set(-0.35 * drawU, 0, 0);

      briggs._curFace = dt < 2.5 ? 'briggs_shock' : 'briggs_grit';
      tank._curFace = 'tank_grit';
      rogue._curFace = 'rogue_panic';
      archer._curFace = 'archer_panic';

      // Sleek compact warning holo cleanly off-axis to top-right (NEVER blocks Briggs's face!)
      setRefs.redWarningPanel.mesh.visible = dt < 3.6;
      setRefs.redWarningPanel.mesh.position.set(-3.4, 5.2 + stanceWobble, 9.4);
      setRefs.redWarningPanel.mesh.rotation.set(0, 0.42, 0);
      setRefs.redWarningPanel.mat.opacity = 0.85 * (0.72 + 0.28 * Math.sin(t * 16));

      camPos.set(lerp(2.2, -1.6, smooth(dt / 6.4)), 3.6, lerp(6.4, 5.6, smooth(dt / 6.4)));
      camTarget.set(-0.2, 3.4, 11.4);
      fov = 50;
    }

    mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [-0.25, 0, 0]);
    mountTo(props.tower_shield, tank.bones.weaponMountL, [0, 0.1, 0], [0, Math.PI * 0.5, 0]);
    mountTo(props.rogue_dagger_L, rogue.bones.weaponMountL, [0, 0, 0], [Math.PI, 0, 0]);
    mountTo(props.rogue_dagger_R, rogue.bones.weaponMountR, [0, 0, 0], [0, 0, 0]);
    mountTo(props.ranger_bow, archer.bones.weaponMountL, [0, 0, 0], [0.15, 0, 0]);
    updateBowVString(bowRefs, 0.0, false);
  }

  // ==========================================================================
  // SCENE 03 (21.0 – 36.0s): MAGMA FISSURES -> BOSS RISES FROM SMOKE -> CLEAVER + ROAR
  // ==========================================================================
  else if (t < 36.0) {
    sets[2].visible = true;
    scene.background.setHex(0x160808);
    lights.warm.color.setHex(0xff5a18);
    lights.warm.intensity = 4.6;
    lights.warm.position.set(0, 1.8, -3.5);
    lights.rim.color.setHex(0xff6a28);
    lights.rim.intensity = 1.9;

    // Magma fissures progressively split open across floor (`21.0..24.5s`)!
    for (let i = 0; i < setRefs.magmaFissures.length; i++) {
      const fm = setRefs.magmaFissures[i];
      const u = smooth(invLerp(21.0 + i * 0.35, 22.8 + i * 0.35, t));
      fm.visible = u > 0.01;
      fm.scale.set(Math.max(0.01, u), 1, Math.max(0.05, u));
    }

    // Goblin King RISES dramatically from deep crouch out of billowing smoke (`22.5..28.5s`)!
    gk.reset(t);
    const riseU = smooth(invLerp(22.5, 28.2, t));
    gk.root.position.set(0, lerp(-3.4, 0.0, riseU), -5.5);
    gk.torso.rotation.x = lerp(0.58, 0.12, riseU) + Math.sin(t * 2.2) * 0.03;
    gk.legL.rotation.x = lerp(-0.78, -0.08, riseU);
    gk.kneeL.rotation.x = lerp(1.38, 0.14, riseU);
    gk.legR.rotation.x = lerp(-0.68, 0.06, riseU);
    gk.kneeR.rotation.x = lerp(1.24, 0.10, riseU);
    gk.armL.rotation.set(lerp(-0.4, -0.25, riseU), 0, lerp(-0.1, -0.42, riseU));
    gk.armR.rotation.set(lerp(-0.3, -0.35, riseU), 0, lerp(0.1, 0.32, riseU));
    gk.elbowR.rotation.set(lerp(-0.9, -0.52, riseU), 0, 0);
    gk.updateCloak(t, 1.6);

    // Squad stepping back in awe/combat readiness
    briggs.root.visible = tank.root.visible = rogue.root.visible = archer.root.visible = true;
    const stepBack = smooth(invLerp(23.0, 27.5, t));
    poseR15Stance(briggs, 0.6, lerp(7.2, 8.8, stepBack), Math.PI, { crouch: 0.22 + breath(0), headPitch: -0.28 });
    poseR15Stance(tank, -2.4, lerp(6.8, 8.2, stepBack), Math.PI - 0.12, { crouch: 0.28 + breath(1), headPitch: -0.26 });
    poseR15Stance(rogue, 3.0, lerp(7.4, 9.0, stepBack), Math.PI + 0.15, { crouch: 0.34 + breath(2), headPitch: -0.28 });
    poseR15Stance(archer, 5.0, lerp(8.4, 10.0, stepBack), Math.PI + 0.22, { crouch: 0.18 + breath(3), headPitch: -0.24 });
    tank.bones.upperArmL.rotation.set(-1.12, 0.28, -0.14);
    tank.bones.lowerArmL.rotation.set(-0.62, 0, 0);
    mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [-0.3, 0, 0]);
    mountTo(props.tower_shield, tank.bones.weaponMountL, [0, 0.1, 0], [0, Math.PI * 0.5, 0]);
    mountTo(props.rogue_dagger_L, rogue.bones.weaponMountL, [0, 0, 0], [Math.PI, 0, 0]);
    mountTo(props.rogue_dagger_R, rogue.bones.weaponMountR, [0, 0, 0], [0, 0, 0]);
    mountTo(props.ranger_bow, archer.bones.weaponMountL, [0, 0, 0], [0.15, 0, 0]);
    updateBowVString(bowRefs, 0.0, false);

    if (t < 28.8) {
      // Shot 03A: Magma splits + billowing smoke + rising silhouette!
      showSmokeRing(vfx, V3(0, 1.2, -4.8), t - 21.0, 7.8, 6.2, 2.8, 0x241618, 12);
      const u = smooth((t - 21.0) / 7.8);
      camPos.set(lerp(-5.5, 4.2, u), lerp(2.6, 5.2, u), lerp(11.5, 13.8, u));
      camTarget.set(0, lerp(3.4, 7.2, u), -5.5);
      fov = 54;
    } else if (t < 32.7) {
      // Shot 03B: Monumental low-angle sweep showcasing crown, emerald muscle, glowing core!
      const u = smooth((t - 28.8) / 3.9);
      camPos.set(lerp(5.2, -3.6, u), lerp(3.2, 7.8, u), lerp(9.4, 8.2, u));
      camTarget.set(0, lerp(5.4, 8.6, u), -5.5);
      fov = 50;
    } else if (t < 34.3) {
      // Shot 03C-1 (32.7..34.3s): Exact narration sync -> dramatic tilt-up along the NOTCHED CLEAVER!
      const u = smooth((t - 32.7) / 1.6);
      gk.armR.rotation.set(-0.55, 0.25, 0.28);
      gk.elbowR.rotation.set(-0.62, 0, 0);
      gk.root.updateMatrixWorld(true);
      gk.mountR.getWorldPosition(_vA);
      camPos.set(_vA.x + 3.2, lerp(_vA.y - 0.8, _vA.y + 4.4, u), _vA.z + 5.6);
      camTarget.set(_vA.x + 0.4, lerp(_vA.y + 0.6, _vA.y + 5.2, u), _vA.z + 1.8);
      fov = 44;
    } else {
      // Shot 03C-2 (34.3..36.0s): Full jaw-opening bellowing ROAR with screen shake & embers!
      const dt = t - 34.3;
      const roar = Math.sin(clamp(dt / 1.4) * Math.PI);
      gk.torso.rotation.x = -0.14 * roar;
      gk.head.rotation.x = -0.28 * roar;
      gk.jaw.rotation.x = 0.72 * roar + 0.08 * Math.sin(t * 28);
      gk.armL.rotation.set(-0.55 * roar, 0, -0.58 * roar);
      gk.armR.rotation.set(-0.55 * roar, 0, 0.58 * roar);
      const shk = Math.sin(t * 68) * 0.16 * roar;
      camPos.set(1.2 + shk, 9.6 + shk * 0.6, 2.2);
      camTarget.set(0.0, 10.6, -5.0);
      fov = 42;
    }
  }

  // ==========================================================================
  // SCENE 04 (36.0 – 48.0s): STAGGERED CHARGE -> HERO BOW & ARROWS -> RUBBLE VAULT WRIST SLASH!
  // ==========================================================================
  else if (t < 48.0) {
    sets[2].visible = true;
    scene.background.setHex(0x14090c);
    lights.warm.intensity = 3.2;
    lights.warm.position.set(0, 3.0, -2.5);
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    gk.reset(t);
    briggs.root.visible = tank.root.visible = rogue.root.visible = archer.root.visible = true;
    briggs._curFace = 'briggs_grit';
    tank._curFace = 'tank_grit';
    rogue._curFace = 'rogue_smirk';
    archer._curFace = 'archer_focus';

    // Tank advances steadily left with raised braced tower shield
    const tankAdv = smooth(invLerp(36.0, 41.0, t));
    poseR15Stride(tank, lerp(-3.6, -2.4, tankAdv), lerp(7.8, 3.2, tankAdv), Math.PI - 0.18, t * 5.8 * (1 - 0.7 * tankAdv), { crouch: 0.24 });
    tank.bones.upperArmL.rotation.set(-1.26, 0.35, -0.10);
    tank.bones.lowerArmL.rotation.set(-0.72, 0, 0);
    mountTo(props.tower_shield, tank.bones.weaponMountL, [0, 0.12, 0], [0, Math.PI * 0.5, 0]);

    // ROGUE TWIN-DAGGER LOW FLANK SLASH (`36.0..39.0s` — REAL CONTACT ON GK LEFT SHIN!)
    if (t < 39.2) {
      const ru = clamp((t - 36.0) / 3.0);
      const rx = lerp(3.4, -1.8, smooth(clamp(ru / 0.55)));
      const rz = lerp(6.8, -2.9, smooth(clamp(ru / 0.55)));
      if (t < 37.6) {
        poseR15Stride(rogue, rx, rz, Math.PI + 0.45, t * 9.5, { crouch: 0.46, leanFwd: 0.38, strideLen: 0.84 });
      } else {
        // Two snappy twin-dagger X-slashes hitting GK's left greave at 37.85s & 38.45s!
        const sw1 = easeInCubic(invLerp(37.62, 37.85, t));
        const sw2 = easeInCubic(invLerp(38.18, 38.45, t));
        poseR15Stance(rogue, -1.8, -2.9, Math.PI - 0.25, { crouch: 0.48, torsoYaw: lerp(-0.6, 0.7, sw1) - lerp(0, 1.2, sw2) });
        rogue.bones.upperArmR.rotation.set(-1.35 + sw1 * 0.85, 0.35, 0.45);
        rogue.bones.lowerArmR.rotation.set(-0.45, 0, 0);
        rogue.bones.upperArmL.rotation.set(-1.25 + sw2 * 0.90, -0.35, -0.45);
        rogue.bones.lowerArmL.rotation.set(-0.42, 0, 0);
        if (t >= 37.85 && t < 38.25) triggerImpactBurst(vfx, V3(-1.45, 2.1, -4.1), t - 37.85, camPos, 0xd888ff, 0.95, 0.32);
        if (t >= 38.45 && t < 38.88) triggerImpactBurst(vfx, V3(-1.35, 2.4, -4.1), t - 38.45, camPos, 0xd888ff, 1.05, 0.34);
        // GK reacts to dagger stings!
        if (t >= 37.85) gk.legL.rotation.x -= 0.14 * Math.sin(clamp((t - 37.85) / 0.4) * Math.PI);
      }
    } else {
      // Move Rogue cleanly to LEFT flank (-3.8, 1.8) so Briggs's vault lane (+2.4) is 100% unobstructed!
      poseR15Stance(rogue, -3.8, 1.8, Math.PI - 0.35, { crouch: 0.36 + breath(2) });
    }
    mountTo(props.rogue_dagger_L, rogue.bones.weaponMountL, [0, 0, 0], [Math.PI, 0, 0]);
    mountTo(props.rogue_dagger_R, rogue.bones.weaponMountR, [0, 0, 0], [0, 0, 0]);

    // HERO ARCHERY EXECUTION (REAL SIDEWAYS STANCE, FLEXING RECURVE BOW, V-STRING, TANGENT FLAMING ARROWS!)
    {
      const archerPos = V3(5.6, 0, 7.2);
      const aimTarget = V3(0.4, 8.2, -3.4); // Goblin King right armored shoulder/chest front!
      const toTarget = _vA.subVectors(aimTarget, V3(archerPos.x, 3.8, archerPos.z)).normalize();
      const targetYaw = Math.atan2(toTarget.x, toTarget.z);
      // Proper sideways archery stance: body stands ~72° off target line so left shoulder aims dead at boss!
      poseR15Stance(archer, archerPos.x, archerPos.z, targetYaw - 1.22, {
        crouch: 0.16 + breath(3),
        torsoYaw: 0.38,
        headYaw: 0.82,
        headPitch: -0.22,
      });

      // 2 crisp deliberate archery shots during 38.8..42.6s (Shot 1 release @ 40.05s, Shot 2 release @ 41.55s!)
      const shots = [
        { start: 38.85, release: 40.05, hit: 40.50, target: V3(1.1, 8.4, -3.4) },
        { start: 40.55, release: 41.55, hit: 42.00, target: V3(-0.6, 7.8, -3.4) },
      ];
      let curDraw = 0.0;
      let nocked = true;
      let vibPhase = 0.0;
      let releaseFollow = 0.0;
      for (const sh of shots) {
        if (t >= sh.start && t < sh.release) {
          curDraw = smooth(invLerp(sh.start + 0.15, sh.release - 0.10, t));
          nocked = true;
        } else if (t >= sh.release && t < sh.release + 0.45) {
          const rdt = t - sh.release;
          curDraw = 0.0;
          nocked = false;
          vibPhase = rdt;
          releaseFollow = easeOutCubic(clamp(rdt / 0.14)) * (1 - clamp((rdt - 0.14) / 0.30));
        }
      }

      // Bow hand (Left arm) extends straight toward target with subtle release kick!
      const bowHandTarget = V3(archerPos.x, 3.85, archerPos.z).addScaledVector(toTarget, 1.38);
      bowHandTarget.y += releaseFollow * 0.16;
      solveR15ArmIK(archer, 'L', bowHandTarget, V3(-0.6, -0.4, -0.3));

      // Place curved recurve bow cleanly at Archer's left grip aiming STRICTLY along `toTarget` (ZERO 90° sideways bug!)
      archer.root.updateMatrixWorld(true);
      archer.bones.weaponMountL.getWorldPosition(_vB);
      placeWorld(props.ranger_bow, scene, _vB, [0, 0, 0], true);
      alignAxisToDir(props.ranger_bow, toTarget, V3(0, 0, 1));
      if (releaseFollow > 0) props.ranger_bow.rotateX(-releaseFollow * 0.16);
      updateBowVString(bowRefs, curDraw, nocked, vibPhase);
      props.ranger_bow.updateMatrixWorld(true);

      // Draw hand (Right arm) tracks exact `Bow_NockPoint` back to Archer's cheek (or snaps back on release!)
      bowRefs.nockPoint.getWorldPosition(_vC);
      if (releaseFollow > 0.02) _vC.addScaledVector(toTarget, -releaseFollow * 0.48);
      solveR15ArmIK(archer, 'R', _vC, V3(0.85, 0.25, -0.35));

      // Real ballistic flight for both flaming arrows aligned 100% tangent to velocity + armor impact sparks!
      shots.forEach((sh, idx) => {
        const ar = props.flightArrows[idx];
        if (!ar) return;
        const fdt = t - sh.release;
        const flightDur = sh.hit - sh.release;
        if (fdt >= 0 && fdt <= flightDur) {
          const p0 = bowHandTarget.clone().addScaledVector(toTarget, 0.15);
          const g = 14.0;
          const vx = (sh.target.x - p0.x) / flightDur;
          const vz = (sh.target.z - p0.z) / flightDur;
          const vy = (sh.target.y - p0.y + 0.5 * g * flightDur * flightDur) / flightDur;
          const curP = V3(p0.x + vx * fdt, p0.y + vy * fdt - 0.5 * g * fdt * fdt, p0.z + vz * fdt);
          const curV = V3(vx, vy - g * fdt, vz).normalize();
          placeWorld(ar, scene, curP, [0, 0, 0], true);
          alignAxisToDir(ar, curV, V3(0, 0, 1));
        } else if (fdt > flightDur && fdt < flightDur + 0.55) {
          // Deflect & tumble off GK's iron armor with bright fiery sparks + boss flinch!
          const ddt = fdt - flightDur;
          const bounce = ballisticBounce(sh.target, V3(2.8 * (idx ? -1 : 1), 3.4, 5.2), ddt, 0.12, 22.0, 0.35);
          placeWorld(ar, scene, bounce.pos, [ddt * 11, ddt * 8, ddt * 9], true);
          triggerImpactBurst(vfx, sh.target, ddt, camPos, 0xff8c28, 1.25, 0.38);
          gk.torso.rotation.y += (idx ? 0.10 : -0.10) * Math.sin(clamp(ddt / 0.32) * Math.PI);
          gk.head.rotation.y += (idx ? 0.14 : -0.14) * Math.sin(clamp(ddt / 0.32) * Math.PI);
        }
      });
    }

    // BRIGGS RUBBLE VAULT & REAL WRIST SLASH (`42.0..48.0s`, EXACT HIT @ `45.15s`!)
    if (t < 42.0) {
      // Keep Briggs cleanly away from Archer's shot line (x=0.2 -> 1.8) until 42.0s!
      const adv = smooth(invLerp(36.0, 41.8, t));
      poseR15Stride(briggs, lerp(0.2, 2.2, adv), lerp(8.4, 5.4, adv), Math.PI + 0.14, t * 7.8, { crouch: 0.24, leanFwd: 0.28, strideLen: 0.78 });
      briggs.bones.upperArmR.rotation.set(-0.62, 0, 0.26);
      briggs.bones.lowerArmR.rotation.set(-0.48, 0, 0);
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [-0.25, 0, 0]);
    } else {
      const hs = applyHitstop(t, 45.15, 0.067); // 4-frame hitstop on wrist strike!
      const te = hs.tEff;
      // GK raises right arm/cleaver forward so wrist is clearly targetable at `(3.1, 6.4, -2.8)`!
      const gkReact = smooth(invLerp(45.15, 45.65, te));
      gk.armR.rotation.set(-0.92 - gkReact * 0.45, 0.22 - gkReact * 0.32, 0.24 + gkReact * 0.28);
      gk.elbowR.rotation.set(-0.55 + gkReact * 0.20, 0, 0);
      gk.head.rotation.set(-0.12 * gkReact, -0.32 * gkReact, 0);
      gk.jaw.rotation.x = 0.55 * gkReact;
      gk.root.updateMatrixWorld(true);
      const wristTarget = new T.Vector3();
      gk.handR.getWorldPosition(wristTarget);

      if (te < 43.4) {
        // Sprint onto VaultRubblePile `(2.4, 0, 4.2)` and plant boot to leap!
        const u = smooth(invLerp(42.0, 43.4, te));
        const ry = u > 0.55 ? smooth((u - 0.55) / 0.45) * 1.15 : 0;
        poseR15Stance(briggs, 2.4, lerp(5.6, 4.2, u), Math.PI + 0.12, { crouch: 0.42 * smooth(invLerp(42.7, 43.4, te)), torsoPitch: 0.34, floorY: ry });
        briggs.bones.upperArmR.rotation.set(-2.2, 0.1, 0.25);
        briggs.bones.lowerArmR.rotation.set(-0.85, 0, 0);
      } else if (te < 45.9) {
        // Crisp parabolic aerial vault -> downward gilded slash right onto GK's wrist (`45.15s`)!
        const u = clamp((te - 43.4) / 2.5);
        const bx = lerp(2.4, wristTarget.x + 1.1, easeOutCubic(clamp(u / 0.7)));
        const bz = lerp(4.2, wristTarget.z + 2.35, easeOutCubic(clamp(u / 0.7)));
        const by = 1.15 * (1 - u) + Math.sin(u * Math.PI) * 4.4;
        briggs.resetPose();
        briggs.root.position.set(bx + hs.vib * 0.04, Math.max(0.0, by), bz);
        briggs.root.rotation.set(0, Math.PI + 0.16, 0);
        // Tucked airborne knees!
        briggs.bones.upperLegL.rotation.set(-0.95, 0, -0.14);
        briggs.bones.lowerLegL.rotation.set(1.42, 0, 0);
        briggs.bones.upperLegR.rotation.set(-0.55, 0, 0.14);
        briggs.bones.lowerLegR.rotation.set(1.15, 0, 0);

        const swingU = easeInQuart(invLerp(44.65, 45.15, te));
        const followU = easeOutBack(invLerp(45.15, 45.75, te));
        briggs.bones.upperTorso.rotation.set(lerp(-0.35, 0.45, swingU), lerp(-0.55, 0.52, swingU), 0);
        if (te < 45.15) {
          briggs.bones.upperArmR.rotation.set(lerp(-2.55, -1.35, swingU), 0.15, 0.22);
          briggs.bones.lowerArmR.rotation.set(lerp(-0.95, -0.25, swingU), 0, 0);
        } else {
          briggs.bones.upperArmR.rotation.set(lerp(-1.35, -0.22, followU), -0.25, 0.35);
          briggs.bones.lowerArmR.rotation.set(-0.35, 0, 0);
        }
        briggs.bones.upperArmL.rotation.set(-0.85, 0.25, -0.45);
        briggs.bones.lowerArmL.rotation.set(-0.75, 0, 0);
        // Aim gilded sword straight onto wrist contact point during hit!
        if (te >= 44.95 && te <= 45.45) {
          solveR15ArmIK(briggs, 'R', wristTarget.clone().add(V3(0.4, 0.5, 1.5)));
        }
      } else {
        // Clean crouched landing back on stone at `(4.2, 0, 3.8)`!
        const lu = smooth(invLerp(45.9, 47.0, te));
        poseR15Stance(briggs, lerp(3.8, 4.4, lu), lerp(0.8, 3.8, lu), Math.PI + 0.25, {
          crouch: lerp(0.58, 0.22, lu),
          torsoPitch: lerp(0.42, 0.18, lu),
        });
        briggs.bones.upperArmR.rotation.set(-0.75, 0.12, 0.28);
        briggs.bones.lowerArmR.rotation.set(-0.48, 0, 0);
      }
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [0.08, 0, 0]);

      if (t >= 45.15 && t < 45.55) {
        showSlashArc(vfx.briggsArc, wristTarget.clone().add(V3(0.1, 0.2, 0.6)), [0.35, 0.4, 0.9], 1.15, t - 45.15, 0.26, 0xffd658);
        triggerImpactBurst(vfx, wristTarget, t - 45.15, camPos, 0xffd658, 1.55, 0.38);
      }
    }

    // Scene 04 Cameras (100% Unobstructed Side/3-4 Hero Framing on Vertical Bow + Flaming Arrow Impact + Vault!)
    if (t < 39.0) {
      const u = smooth((t - 36.0) / 3.0);
      camPos.set(lerp(-6.4, -5.2, u), lerp(3.4, 2.9, u), lerp(9.4, 3.2, u));
      camTarget.set(lerp(-0.5, -1.2, u), lerp(3.0, 2.4, u), lerp(1.0, -3.4, u));
      fov = 54;
    } else if (t < 40.12) {
      // Cut 04B-1 (39.0..40.12s): OPEN FRONT-OUTER-RIGHT 3/4 PROFILE (z = 2.0 < archer.z = 7.2 — IN FRONT OF BOW!)
      // Shows Archer's focused face, sideways stance, FULL vertical flexing recurve bow, V-string & flaming arrow!
      const u = smooth((t - 39.0) / 1.12);
      camPos.set(lerp(9.6, 9.0, u), 4.05, lerp(2.4, 1.8, u));
      camTarget.set(5.1, 3.85, 6.7);
      fov = 50;
    } else if (t < 40.82) {
      // Cut 04B-2 (40.12..40.82s): Dynamic flaming-arrow impact shot! Watch arrow streak in & spark off GK's shoulder!
      const u = smooth((t - 40.12) / 0.70);
      camPos.set(lerp(8.4, 7.2, u), lerp(6.6, 7.6, u), lerp(5.2, 3.6, u));
      camTarget.set(lerp(2.4, 0.9, u), lerp(6.4, 8.2, u), lerp(1.0, -3.2, u));
      fov = 52;
    } else if (t < 42.0) {
      // Cut 04B-3 (40.82..42.0s): Front-right 3/4 view of Archer drawing & loosing Shot #2 cleanly!
      const u = smooth((t - 40.82) / 1.18);
      camPos.set(lerp(9.2, 8.6, u), 4.1, lerp(2.2, 1.6, u));
      camTarget.set(5.0, 3.9, 6.6);
      fov = 50;
    } else if (t < 44.6) {
      // Cut 04C (42.0..44.6s): OPEN FRONT-LEFT 3/4 VIEW of Briggs's face, gilded blade & clean rubble vault!
      const u = smooth((t - 42.0) / 2.6);
      camPos.set(lerp(-4.8, -3.8, u), lerp(3.6, 5.8, u), lerp(9.2, 6.8, u));
      camTarget.set(lerp(2.4, 2.8, u), lerp(2.8, 5.4, u), lerp(4.0, 0.4, u));
      fov = 54;
    } else {
      // Cut 04D (44.6..48.0s): Wide hero side-front view showing FULL airborne Briggs slamming gilded blade onto GK's wrist!
      const shk = (t >= 45.15 && t < 45.45) ? Math.sin(t * 78) * 0.18 : 0;
      const u = smooth(invLerp(44.6, 48.0, t));
      camPos.set(lerp(-4.6, -2.0, u) + shk, lerp(6.8, 5.4, u) + shk * 0.4, lerp(7.6, 9.6, u));
      camTarget.set(lerp(2.8, 3.4, u), lerp(6.2, 3.8, u), lerp(-0.8, 1.4, u));
      fov = 56;
    }
  }

  // ==========================================================================
  // SCENE 05 (48.0 – 60.0s): UNOBSTRUCTED OVERHEAD CLEAVER SLAM & TANK SHIELD SPLIT!
  // ==========================================================================
  else if (t < 60.0) {
    sets[2].visible = true;
    scene.background.setHex(0x160808);
    lights.warm.intensity = t >= 53.0 ? 5.2 : 3.2;
    lights.warm.position.set(-1.2, 1.5, 2.2);
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    const hs = applyHitstop(t, 53.00, 0.067); // 4-frame hard hitstop on exact shield split!
    const te = hs.tEff;
    if (t >= 53.00 && t < 53.05) impactFlash = 2; // 3-frame B&W manga impact flash!

    gk.reset(te);
    gk.root.position.set(-0.6, 0, -4.4);
    briggs.root.visible = tank.root.visible = true;
    briggs._curFace = t < 53.0 ? 'briggs_shock' : 'briggs_grit';
    tank._curFace = t < 52.0 ? 'tank_grit' : 'tank_panic';

    // GK overhead raise (48..52.2s) -> brutal easeInQuart slam hitting shield dead-on @ 53.00s -> wrench up (57..60s)!
    if (te < 52.25) {
      const wind = smooth(invLerp(48.0, 51.8, te));
      gk.torso.rotation.set(-0.22 * wind, -0.18 * wind, 0);
      gk.head.rotation.x = -0.18 * wind;
      gk.jaw.rotation.x = 0.65 * wind;
      gk.armR.rotation.set(lerp(-0.5, -2.75, wind), 0.12, 0.20);
      gk.elbowR.rotation.set(lerp(-0.45, -0.35, wind), 0, 0);
      gk.armL.rotation.set(-1.6 * wind, 0.2, -0.35);
    } else if (te < 53.00) {
      const chop = easeInQuart(invLerp(52.25, 53.00, te));
      gk.torso.rotation.set(lerp(-0.22, 0.44, chop), lerp(-0.18, 0.14, chop), 0);
      gk.armR.rotation.set(lerp(-2.75, -0.58, chop), 0.10, 0.06);
      gk.elbowR.rotation.set(lerp(-0.35, -0.12, chop), 0, 0);
    } else if (te < 57.0) {
      // Cleaver embedded deep into cracked obsidian right where shield stood!
      const settle = easeOutCubic(invLerp(53.00, 53.35, te));
      gk.torso.rotation.set(0.44 + settle * 0.08, 0.14, 0);
      gk.armR.rotation.set(-0.58 + settle * 0.18 + hs.vib * 0.03, 0.10, 0.06);
      gk.elbowR.rotation.set(-0.12, 0, 0);
    } else {
      // Sc 05E (57..60s): GK wrenches heavy cleaver up out of cracked stone (ZERO frozen statue!)
      const pull = smooth(invLerp(57.0, 59.8, te));
      gk.torso.rotation.set(lerp(0.52, 0.08, pull), lerp(0.14, -0.10, pull), 0);
      gk.armR.rotation.set(lerp(-0.40, -1.15, pull), 0.12, 0.22);
      gk.elbowR.rotation.set(lerp(-0.12, -0.58, pull), 0, 0);
      gk.jaw.rotation.x = 0.25 + 0.15 * Math.sin(t * 6);
      if (t >= 57.4 && t < 59.2) showSmokeRing(vfx, V3(-0.9, 0.3, 2.2), t - 57.4, 1.8, 2.4, 0.85, 0x322826, 6);
    }
    gk.updateCloak(te, te >= 52.25 && te < 54.0 ? 2.4 : 1.1);

    // TANK BRACING SHIELD (48..53s) -> EXACT SPLIT & BALLISTIC TUMBLE (53..60s)!
    const shieldImpactPos = V3(-1.1, 2.15, 2.2);
    if (te < 53.00) {
      poseR15Stance(tank, -1.2, 3.0, Math.PI + 0.06, {
        crouch: 0.36 + smooth(invLerp(51.0, 53.0, te)) * 0.16,
        torsoPitch: 0.18,
        headPitch: -0.28,
      });
      // BOTH arms raised firmly bracing the curved blue-and-gold Tower Shield dead-center in front of chest!
      tank.bones.upperArmL.rotation.set(-1.32, 0.42, -0.08);
      tank.bones.lowerArmL.rotation.set(-0.82, 0, 0);
      tank.bones.upperArmR.rotation.set(-1.24, -0.46, 0.08);
      tank.bones.lowerArmR.rotation.set(-0.88, 0, 0);
      placeWorld(props.tower_shield, scene, V3(-1.1, 2.25, 2.05), [-0.14, Math.PI, 0], true);
    } else {
      const dt = te - 53.00;
      // Split tower shield cleanly outward into 2 spinning halves AWAY from the cleaver (ZERO blade intersection!)
      placeWorld(props.tower_shield, scene, V3(-1.1, 2.25, 2.05), [-0.14, Math.PI, 0], true);
      const bL = ballisticBounce(V3(-0.4, 0, 0), V3(-6.2, 4.8, 2.6), dt, -1.95, 22.0, 0.38);
      const bR = ballisticBounce(V3( 0.4, 0, 0), V3( 6.4, 5.2, 2.8), dt, -1.95, 22.0, 0.38);
      props.shieldHalfL.position.copy(bL.pos);
      props.shieldHalfL.rotation.set(bL.grounded ? -Math.PI * 0.48 : dt * 6.5, 0.4, bL.grounded ? 0.2 : dt * 5.2);
      props.shieldHalfR.position.copy(bR.pos);
      props.shieldHalfR.rotation.set(bR.grounded ? -Math.PI * 0.48 : -dt * 6.2, -0.5, bR.grounded ? -0.3 : -dt * 5.8);

      // Tank ballistic tumble + bounce + panting recovery on elbows (`minY >= 0.42`, ZERO underground sink!)
      if (dt < 1.85) {
        const tb = ballisticBounce(V3(-1.2, 0.85, 3.0), V3(-4.6, 7.6, 7.8), dt, 0.46, 22.0, 0.40, 0.90);
        tank.resetPose();
        tank.root.position.copy(tb.pos);
        const spin = clamp(dt / 1.15);
        tank.root.rotation.set(lerp(-0.2, -Math.PI * 0.48, easeOutCubic(spin)), Math.PI + 0.45 * spin, 0.35 * (1 - spin));
        tank.bones.upperArmL.rotation.set(-2.1 + 0.4 * Math.sin(dt * 16), 0, -0.5);
        tank.bones.lowerArmL.rotation.set(-0.6, 0, 0);
        tank.bones.upperArmR.rotation.set(-1.9 - 0.4 * Math.sin(dt * 16), 0, 0.5);
        tank.bones.lowerArmR.rotation.set(-0.6, 0, 0);
        tank.bones.upperLegL.rotation.set(-0.5 + 0.4 * Math.sin(dt * 14), 0, 0);
        tank.bones.lowerLegL.rotation.set(0.8, 0, 0);
        tank.bones.upperLegR.rotation.set(-0.3 - 0.4 * Math.sin(dt * 14), 0, 0);
        tank.bones.lowerLegR.rotation.set(0.6, 0, 0);
      } else {
        // Alive breathing & groaning propping weakly on elbows (ZERO dead statue freeze!)
        const rdt = dt - 1.85;
        const heave = Math.sin(rdt * 4.2) * 0.07;
        tank.resetPose();
        tank.root.position.set(-7.6, 0.46, 12.6);
        tank.root.rotation.set(-Math.PI * 0.46 + heave, Math.PI + 0.45, 0.05 * Math.sin(rdt * 2.1));
        tank.bones.upperTorso.rotation.set(0.26 + heave, 0, 0);
        tank.bones.head.rotation.set(0.32 + 0.08 * Math.sin(rdt * 3.1), 0.14 * Math.sin(rdt * 1.8), 0);
        tank.bones.upperArmL.rotation.set(-0.95, 0, -0.38);
        tank.bones.lowerArmL.rotation.set(-1.05, 0, 0);
        tank.bones.upperArmR.rotation.set(-0.85, 0, 0.35);
        tank.bones.lowerArmR.rotation.set(-0.95, 0, 0);
        tank.bones.upperLegL.rotation.set(-0.22, 0, 0);
        tank.bones.lowerLegL.rotation.set(0.38, 0, 0);
      }

      // Massive crisp outer shockwave ring, sparks, flying debris & dust on exact 53.00s impact!
      triggerImpactBurst(vfx, shieldImpactPos, dt, camPos, 0xffaa38, 2.0, 0.48);
      if (dt < 0.72) {
        vfx.shockRing.mesh.visible = true;
        vfx.shockRing.mesh.position.set(-1.1, 0.22, 2.2);
        vfx.shockRing.mesh.rotation.set(-Math.PI * 0.5, 0, 0);
        vfx.shockRing.mesh.scale.setScalar(0.8 + easeOutCubic(dt / 0.72) * 3.8);
        vfx.shockRing.mat.color.setHex(0xff9a34);
        vfx.shockRing.mat.opacity = 0.85 * Math.sin(clamp(dt / 0.72) * Math.PI) ** 0.55;
      }
      showDebrisBurst(setRefs.arenaShards, V3(-1.1, 0.6, 2.2), dt, 6.0, 1.05);
      showSmokeRing(vfx, V3(-1.1, 0.4, 2.2), dt, 2.2, 4.4, 1.25, 0x3a2c28, 6);
    }

    // Briggs stays VISIBLE on the right flank bracing & skidding back from the shockwave (NEVER hidden!)
    const bRec = easeOutCubic(invLerp(53.0, 53.9, te));
    poseR15Stance(briggs, 5.2 + bRec * 1.2, 4.6 + bRec * 1.6, Math.PI + 0.32, {
      crouch: 0.26 + bRec * 0.16,
      torsoPitch: 0.22,
    });
    briggs.bones.upperArmL.rotation.set(-1.55, 0.42, -0.35);
    briggs.bones.lowerArmL.rotation.set(-0.85, 0, 0);
    mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [-0.35, 0, 0]);

    // 100% UNOBSTRUCTED FRONT-SIDE CAMERAS (SHOWS FULL CURVED TOWER SHIELD + CLEAVER IMPACT + BOTH SPLITTING HALVES!)
    if (t < 51.0) {
      const u = smooth((t - 48.0) / 3.0);
      camPos.set(lerp(4.8, 3.6, u), lerp(4.2, 6.2, u), lerp(10.8, 9.6, u));
      camTarget.set(-0.6, lerp(6.8, 8.8, u), -3.8);
      fov = 56;
    } else if (t < 53.0) {
      // FRONT-3/4 SIDE OF TANK (z = -0.6 < tank.z = 3.0): Unmistakable gleaming curved Tower Shield + cleaver plunging down!
      const u = smooth((t - 51.0) / 2.0);
      camPos.set(lerp(4.6, 5.2, u), lerp(2.8, 3.2, u), lerp(-0.8, -0.2, u));
      camTarget.set(-1.1, lerp(2.2, 2.4, u), 2.3);
      fov = 52;
    } else if (t < 57.0) {
      // Tracks BOTH spinning shield halves flying outward & Tank tumbling physically across cobblestones!
      const dt = t - 53.0;
      const shk = dt < 0.40 ? Math.sin(t * 82) * 0.24 * (1 - dt / 0.40) : 0;
      const pan = smooth(clamp(dt / 2.2));
      camPos.set(lerp(5.2, 1.2, pan) + shk, lerp(3.2, 3.8, pan) + shk * 0.4, lerp(-0.2, 15.8, pan));
      camTarget.set(lerp(-1.1, -6.2, pan), lerp(2.2, 1.3, pan), lerp(2.2, 11.4, pan));
      fov = 54;
    } else {
      const u = smooth((t - 57.0) / 3.0);
      camPos.set(lerp(5.8, 4.4, u), lerp(4.4, 5.8, u), lerp(9.4, 8.2, u));
      camTarget.set(-0.6, lerp(3.2, 5.4, u), -2.4);
      fov = 50;
    }
  }

  // ==========================================================================
  // SCENE 06 (60.0 – 73.0s): 4 DISTINCT ACTION CUTS (ROLL -> SHIN X-SLASHES -> STOMP -> WRIST SHOCK!)
  // ==========================================================================
  else if (t < 73.0) {
    sets[2].visible = true;
    scene.background.setHex(0x16090c);
    lights.warm.intensity = 3.6;
    lights.warm.position.set(0, 2.4, -2.5);
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    gk.reset(t);
    gk.root.position.set(0, 0, -5.2);
    briggs.root.visible = true;
    briggs._curFace = t < 69.5 ? 'briggs_grit' : 'briggs_bruised';

    if (t < 63.0) {
      // Cut 06A (60.0..63.0s): GK sweeps cleaver low -> Briggs executes REAL tucked forward combat roll underneath!
      const dt = t - 60.0;
      const sw = easeInCubic(invLerp(0.15, 1.35, dt));
      gk.torso.rotation.set(0.28, lerp(-0.65, 0.72, sw), 0);
      gk.armR.rotation.set(-0.85, lerp(-0.6, 0.85, sw), 0.65);
      gk.elbowR.rotation.set(-0.22, 0, 0);
      showSlashArc(vfx.bossArc, V3(0, 2.6, -1.8), [0.12, lerp(-0.8, 0.9, sw), 0.15], 0.95, dt - 0.55, 0.55, 0xff5a28);

      const rollU = clamp((dt - 0.35) / 1.15);
      const bx = lerp(3.4, -2.2, smooth(clamp(dt / 2.2)));
      const bz = lerp(3.6, -1.9, smooth(clamp(dt / 2.2)));
      if (dt >= 0.35 && dt < 1.50) {
        // Real forward somersault combat roll on stone (`y >= 0.6`)!
        briggs.resetPose();
        briggs.root.position.set(bx, 0.75 + Math.sin(rollU * Math.PI) * 0.45, bz);
        briggs.root.rotation.set(rollU * Math.PI * 2, Math.PI - 0.55, 0);
        briggs.bones.upperLegL.rotation.set(-1.35, 0, 0);
        briggs.bones.lowerLegL.rotation.set(1.85, 0, 0);
        briggs.bones.upperLegR.rotation.set(-1.35, 0, 0);
        briggs.bones.lowerLegR.rotation.set(1.85, 0, 0);
        briggs.bones.upperArmL.rotation.set(-1.45, 0, -0.2);
        briggs.bones.lowerArmL.rotation.set(-1.2, 0, 0);
      } else {
        poseR15Stance(briggs, bx, bz, Math.PI - 0.35, { crouch: 0.46, torsoPitch: 0.32 });
      }
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [0.12, 0, 0]);
      camPos.set(lerp(5.8, -5.6, smooth(dt / 3.0)), 2.2, lerp(6.8, 3.8, smooth(dt / 3.0)));
      camTarget.set(bx * 0.6, 2.1, bz - 0.8);
      fov = 54;
    } else if (t < 66.0) {
      // Cut 06B (63.0..66.0s): OPEN FRONT-SIDE FLANK CAMERA — dynamic weaving 4-slash gilded flurry across GK's shin!
      // (ZERO behind-Briggs-back blockage — shows Briggs's fierce face, agile footwork, full gilded sword & iron sparks!)
      const strikes = [63.35, 64.05, 64.75, 65.45];
      let hs = { tEff: t, vib: 0 };
      let activeIdx = 0;
      for (let i = 0; i < strikes.length; i++) {
        if (t >= strikes[i] - 0.35 && t < strikes[i] + 0.35) {
          hs = applyHitstop(t, strikes[i], 0.05); // 3f hitstop each slash!
          activeIdx = i;
        }
      }
      const dt6 = hs.tEff - 63.0;
      const cycle = (dt6 % 0.70) / 0.70;
      const sideSign = activeIdx % 2 === 0 ? 1 : -1;
      const strikeU = easeInCubic(invLerp(0.12, 0.50, cycle));
      const recU = easeOutCubic(invLerp(0.50, 0.95, cycle));
      const shinContact = V3(-1.35, 1.95 + (activeIdx % 2) * 0.50, -4.05);
      // Dynamic sidestepping weave along the front-left of GK's leg (ZERO static planted feet!)
      const bx = -2.35 + Math.sin(dt6 * 3.8) * 0.75 + hs.vib * 0.03;
      const bz = -1.65 + Math.cos(dt6 * 3.8) * 0.38;

      poseR15Stance(briggs, bx, bz, Math.PI - 0.35 + sideSign * 0.16, {
        crouch: 0.40 + 0.10 * strikeU,
        torsoPitch: 0.30,
        torsoYaw: sideSign * lerp(-0.85, 0.95, strikeU) * (1 - recU * 0.45),
        footLOff: [-0.15, 0.42 * sideSign],
        footROff: [0.15, -0.35 * sideSign],
      });
      // Wide sweeping overhead/diagonal full-extension gilded sword arc right across GK's armored shin!
      briggs.bones.upperArmR.rotation.set(lerp(-1.95, -0.78, strikeU), sideSign * lerp(-0.85, 0.95, strikeU), 0.45);
      briggs.bones.lowerArmR.rotation.set(lerp(-0.65, -0.18, strikeU), 0, 0);
      briggs.bones.upperArmL.rotation.set(-1.15, 0.42, -0.32);
      briggs.bones.lowerArmL.rotation.set(-0.78, 0, 0);
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [0.22, sideSign * 0.25, 0]);

      // Visible blazing golden slash crescent & iron-hide sparks on EVERY hit!
      const hdt = t - strikes[activeIdx];
      if (hdt >= 0 && hdt < 0.30) {
        showSlashArc(vfx.briggsArc, shinContact.clone().add(V3(0.25, 0.15, 0.45)), [0.28 * sideSign, 0.55, sideSign * 0.72], 0.95, hdt, 0.24, 0xffd658);
        triggerImpactBurst(vfx, shinContact, hdt, camPos, 0xffaa36, 1.35, 0.28);
        gk.legL.rotation.x -= 0.10 * Math.sin(clamp(hdt / 0.24) * Math.PI);
      }
      gk.head.rotation.set(0.35, -0.35, 0); // GK glares down at Briggs!
      // PURE 90° LEFT-FRONT SIDE PROFILE (-8.2, 2.7, -3.6 -> -1.8, 2.2, -2.6):
      // Shows Briggs's front/side lunge, fierce face, glowing gilded saber & sparks hitting GK's shin on the left/right!
      camPos.set(lerp(-8.4, -7.8, smooth(dt6 / 3.0)) + hs.vib * 0.12, 2.75, lerp(-3.8, -2.8, smooth(dt6 / 3.0)));
      camTarget.set(-1.8, 2.25, -2.7);
      fov = 52;
    } else if (t < 69.5) {
      // Cut 06C (66.0..69.5s): GK heavy stomp + chop -> Briggs continuously dashes right across arena (ZERO teleport!)
      const dt = t - 66.0;
      const stompU = easeInQuart(invLerp(0.2, 0.85, dt));
      if (dt < 1.2) {
        gk.legL.rotation.x = lerp(-0.55, 0.0, stompU);
        gk.kneeL.rotation.x = lerp(0.95, 0.14, stompU);
        if (dt >= 0.85 && dt < 1.35) {
          triggerImpactBurst(vfx, V3(-1.5, 0.15, -4.5), dt - 0.85, camPos, 0xff7828, 1.6, 0.40);
          showSmokeRing(vfx, V3(-1.5, 0.2, -4.5), dt - 0.85, 1.0, 3.8, 1.2, 0x342826, 6);
        }
      }
      const dashU = smooth(invLerp(0.5, 2.4, dt));
      const bx = lerp(-2.5, 2.7, dashU);
      const bz = lerp(-2.1, -1.8, Math.sin(dashU * Math.PI) * 0.5) + Math.sin(dashU * Math.PI) * 2.2;
      const byaw = dashU < 0.88 ? Math.atan2(2.7 - (-2.5), 0.4) : Math.PI + 0.42;
      if (dashU < 0.90) {
        poseR15Stride(briggs, bx, bz, byaw, dt * 11.5, { crouch: 0.36, leanFwd: 0.34, strideLen: 0.85 });
      } else {
        poseR15Stance(briggs, bx, bz, Math.PI + 0.42, { crouch: 0.38 });
      }
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [0.05, 0, 0]);
      gk.torso.rotation.y = lerp(-0.32, 0.35, dashU);
      const shk = (dt >= 0.85 && dt < 1.15) ? Math.sin(t * 75) * 0.22 : 0;
      camPos.set(lerp(-4.2, 6.2, dashU) + shk, 3.8 + shk * 0.4, 4.8);
      camTarget.set(bx * 0.5, 2.6, -2.6);
      fov = 52;
    } else {
      // Cut 06D (69.5..73.0s): Tight shock recoil on Briggs's trembling wrists bouncing off iron hide!
      const dt = t - 69.5;
      const hit1 = 70.35, hit2 = 71.55;
      const rec1 = dt >= 0.85 ? Math.exp(-(dt - 0.85) * 5.0) * Math.sin((dt - 0.85) * 34) : 0;
      const rec2 = dt >= 2.05 ? Math.exp(-(dt - 2.05) * 4.5) * Math.sin((dt - 2.05) * 36) : 0;
      const rec = rec1 + rec2;
      poseR15Stance(briggs, 2.7, -1.9, Math.PI + 0.44, {
        crouch: 0.34,
        torsoPitch: 0.24 - Math.abs(rec) * 0.14,
        torsoYaw: 0.22 + rec * 0.25,
      });
      // Visible violent wrist/elbow shock recoil after striking unyielding steel!
      briggs.bones.upperArmR.rotation.set(-1.12 - rec * 0.45, 0.18, 0.32);
      briggs.bones.lowerArmR.rotation.set(-0.55 - Math.abs(rec) * 0.55, 0, rec * 0.25);
      briggs.bones.handR.rotation.set(rec * 0.38, 0, 0);
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [0.18, 0, 0]);
      if (t >= hit1 && t < hit1 + 0.32) triggerImpactBurst(vfx, V3(1.5, 2.4, -4.1), t - hit1, camPos, 0xffd258, 1.45, 0.30);
      if (t >= hit2 && t < hit2 + 0.35) triggerImpactBurst(vfx, V3(1.4, 2.8, -4.1), t - hit2, camPos, 0xffd258, 1.65, 0.34);
      camPos.set(5.4 + rec * 0.18, 3.2, 1.4);
      camTarget.set(2.2, 2.9, -2.2);
      fov = 44;
    }
  }

  // ==========================================================================
  // SCENE 07 (73.0 – 84.0s): REAL BACKHAND CONTACT -> RUBBLE CRASH -> LOCKED GATE FLEE!
  // ==========================================================================
  else if (t < 84.0) {
    sets[2].visible = true;
    scene.background.setHex(0x16090e);
    lights.warm.intensity = 3.2;
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    if (t < 79.0) {
      // Shots 07A & 07B: GK steps forward & physically swipes Rogue + Archer into SquadCrashRubblePile!
      const hs = applyHitstop(t, 73.65, 0.05);
      const te = hs.tEff;
      gk.reset(te);
      const stepU = smooth(invLerp(73.0, 73.65, te));
      gk.root.position.set(0.6, 0, lerp(-5.0, -2.6, stepU)); // Physically closes distance!
      gk.applyStride(stepU * Math.PI, 0.7);
      const wind = smooth(invLerp(73.0, 73.32, te));
      const swipe = easeInQuart(invLerp(73.32, 73.85, te));
      gk.torso.rotation.y = lerp(0.55 * wind, -0.95, swipe);
      gk.armL.rotation.set(-1.35, lerp(-0.85 * wind, 1.15, swipe), -0.88);
      gk.elbowL.rotation.set(-0.22, 0, 0);

      rogue.root.visible = archer.root.visible = briggs.root.visible = true;
      rogue._curFace = 'rogue_panic';
      archer._curFace = 'archer_panic';
      briggs._curFace = 'briggs_shock';
      poseR15Stance(briggs, -3.4, 2.4, Math.PI - 0.38, { crouch: 0.28 + breath(0) });
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [-0.2, 0, 0]);

      const dt = te - 73.65;
      if (dt < 0) {
        // Rogue & Archer right inside GK's sweep zone (REAL physical contact, NOT 14.7m telekinesis!)
        poseR15Stance(rogue, 2.2, 0.2, Math.PI + 0.35, { crouch: 0.38 });
        poseR15Stance(archer, 3.8, 1.4, Math.PI + 0.42, { crouch: 0.24 });
        mountTo(props.rogue_dagger_L, rogue.bones.weaponMountL, [0, 0, 0], [Math.PI, 0, 0]);
        mountTo(props.rogue_dagger_R, rogue.bones.weaponMountR, [0, 0, 0], [0, 0, 0]);
        mountTo(props.ranger_bow, archer.bones.weaponMountL, [0, 0, 0], [0.15, 0, 0]);
        updateBowVString(bowRefs, 0.0, false);
      } else {
        // Translucent feathered air-wave cone (NEVER opaque beige tape!) + sparks + rock burst!
        if (dt < 0.48) {
          vfx.airCone.mesh.visible = true;
          vfx.airCone.mesh.position.set(2.4 + dt * 6.5, 2.8, 0.4 + dt * 4.5);
          vfx.airCone.mesh.rotation.set(0.3, 0.55, -Math.PI * 0.48);
          vfx.airCone.mesh.scale.setScalar(0.8 + easeOutCubic(dt / 0.48) * 1.9);
          vfx.airCone.mat.color.setHex(0xffd896);
          vfx.airCone.mat.opacity = 0.55 * (1 - dt / 0.48);
        }
        triggerImpactBurst(vfx, V3(2.4, 2.8, 0.4), dt, camPos, 0xffcc68, 1.8, 0.38);
        showDebrisBurst(setRefs.arenaShards, V3(9.8, 1.1, 6.2), dt - 0.95, 2.2, 0.95);
        showSmokeRing(vfx, V3(10.2, 0.5, 6.4), dt - 0.95, 2.2, 4.4, 1.4, 0x342a28, 8);

        // Weapons knocked loose tumbling across stone!
        const bowB = ballisticBounce(V3(3.8, 3.2, 1.4), V3(4.2, 4.4, 5.6), dt, 0.14, 22.0, 0.38);
        placeWorld(props.ranger_bow, scene, bowB.pos, [bowB.grounded ? Math.PI * 0.5 : dt * 6, dt * 4, 0.4], true);
        const dagB = ballisticBounce(V3(2.2, 2.6, 0.2), V3(5.6, 4.8, 4.2), dt, 0.08, 22.0, 0.35);
        placeWorld(props.rogue_dagger_R, scene, dagB.pos, [dagB.grounded ? 0 : dt * 9, dt * 7, 0.3], true);

        // Clean separated victims crashing into SquadCrashRubblePile `(10.6, 0, 6.8)` (`minDist >= 1.8m`, `y >= 0.44`!)
        const launchVictim = (ch, p0, v0, endX, endZ, spinSign) => {
          if (dt < 1.85) {
            const vb = ballisticBounce(p0, v0, dt, 0.44, 22.0, 0.36, 0.95);
            ch.resetPose();
            ch.root.position.copy(vb.pos);
            const u = clamp(dt / 1.15);
            ch.root.rotation.set(lerp(0.2, -Math.PI * 0.46, easeOutCubic(u)), 0.4 + u * 1.1 * spinSign, 0.35 * (1 - u) * spinSign);
            ch.bones.upperArmL.rotation.set(-2.2 + 0.4 * Math.sin(dt * 16), 0, -0.5);
            ch.bones.upperArmR.rotation.set(-2.0 - 0.4 * Math.sin(dt * 16), 0, 0.5);
            ch.bones.lowerLegL.rotation.set(0.85, 0, 0);
            ch.bones.lowerLegR.rotation.set(0.65, 0, 0);
          } else {
            // Scramble onto bent R15 knees looking back in panic (ZERO dead freeze!)
            const su = smooth(clamp((dt - 1.85) / 1.6));
            poseR15Kneel(ch, endX, endZ, Math.PI + 0.55 * spinSign, su * 0.55, {
              torsoPitch: 0.42 - su * 0.14,
              headPitch: -0.25,
              headYaw: 0.28 * Math.sin(t * 4.5),
              tremble: Math.sin(t * 28) * 0.025,
            });
            ch.bones.upperArmL.rotation.set(-0.95, 0, -0.25);
            ch.bones.lowerArmL.rotation.set(-0.65, 0, 0);
            ch.bones.upperArmR.rotation.set(-0.85, 0, 0.25);
            ch.bones.lowerArmR.rotation.set(-0.75, 0, 0);
          }
        };
        launchVictim(rogue,  V3(2.2, 1.0, 0.2), V3(6.2, 7.6, 4.6), 9.0, 5.6,  1);
        launchVictim(archer, V3(3.8, 1.0, 1.4), V3(6.8, 6.8, 5.4), 11.4, 7.8, -1);
      }

      const camU = smooth(invLerp(73.0, 76.2, t));
      const shk = (dt >= 0 && dt < 0.38) ? Math.sin(t * 78) * 0.28 * (1 - dt / 0.38) : 0;
      camPos.set(lerp(-3.8, 4.4, camU) + shk, lerp(4.4, 3.6, camU), lerp(10.6, 13.8, camU));
      camTarget.set(lerp(2.4, 9.8, camU), lerp(3.4, 2.2, camU), lerp(0.4, 6.4, camU));
      fov = 52;
    } else {
      // Shot 07C (79.0..84.0s): FRONT/3-QUARTER panicked sprint toward VISIBLY SEALED GATE!
      const dt = t - 79.0;
      const runU = smooth(clamp(dt / 3.8));
      rogue.root.visible = archer.root.visible = tank.root.visible = true;
      rogue._curFace = 'rogue_panic';
      archer._curFace = 'archer_panic';
      tank._curFace = 'tank_panic';

      const rz = lerp(10.8, 18.6, runU);
      const az = lerp(11.6, 19.0, runU);
      const tz = lerp(12.8, 17.8, runU);
      if (dt < 3.6) {
        poseR15Stride(rogue, -1.6, rz, 0.08, t * 10.5, { crouch: 0.26, leanFwd: 0.38, strideLen: 0.85, armSwing: 1.05 });
        poseR15Stride(archer, 1.6, az, -0.08, t * 10.0 + 1.4, { crouch: 0.22, leanFwd: 0.36, strideLen: 0.82, armSwing: 1.00 });
        // Tank limps heavily clutching wounded ribs (NO glitched shoulder shield!)
        poseR15Stride(tank, -3.6, tz, 0.16, t * 6.4 + 0.8, { crouch: 0.34, leanFwd: 0.28, strideLen: 0.52, armSwing: 0.35 });
        tank.bones.upperArmR.rotation.set(-0.95, -0.52, -0.25);
        tank.bones.lowerArmR.rotation.set(-1.15, 0, 0);
        // Panicked backward glances & shouting mouths!
        rogue.bones.head.rotation.set(-0.12, 0.45 * Math.sin(t * 3.8), 0);
        archer.bones.head.rotation.set(-0.14, -0.45 * Math.sin(t * 3.5), 0);
      } else {
        // Hammering desperately on the SEALED crimson-runed stone slab!
        const bang = Math.sin(t * 18);
        poseR15Stance(rogue, -1.4, 19.2, 0.0, { crouch: 0.22, torsoPitch: 0.22 });
        rogue.bones.upperArmL.rotation.set(-1.55 + bang * 0.35, 0, 0);
        rogue.bones.upperArmR.rotation.set(-1.55 - bang * 0.35, 0, 0);
        poseR15Stance(archer, 1.4, 19.2, 0.0, { crouch: 0.20, torsoPitch: 0.22 });
        archer.bones.upperArmL.rotation.set(-1.55 - bang * 0.35, 0, 0);
        archer.bones.upperArmR.rotation.set(-1.55 + bang * 0.35, 0, 0);
        poseR15Kneel(tank, -3.4, 18.2, 0.18, 0.35, { torsoPitch: 0.45 });
      }
      // Front-3/4 camera beside the sealed gate looking straight at their terrified faces!
      camPos.set(lerp(4.8, 5.4, runU), 3.6, lerp(19.6, 15.8, runU));
      camTarget.set(-0.4, 3.2, lerp(13.8, 19.6, runU));
      fov = 52;
    }
  }

  // ==========================================================================
  // SCENE 08 (84.0 – 97.0s): 3 REAL BLADE-ON-BLADE PARRIES -> BLADE-LOCK KNEE BUCKLE!
  // ==========================================================================
  else if (t < 97.0) {
    sets[2].visible = true;
    scene.background.setHex(0x16080c);
    lights.warm.intensity = 3.6;
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    briggs.root.visible = true;
    if (t < 91.0) {
      // Shots 08A & 08B (84..91s): 3 REAL blade-on-blade parry clashes (`85.10s`, `87.25s`, `89.40s`)!
      // Strict boss cylinder clearance (`z >= +1.8m`, ZERO cleaver-through-head clipping!)
      const clashes = [85.10, 87.25, 89.40];
      let hs = { tEff: t, vib: 0 };
      let ci = 0;
      for (let i = 0; i < clashes.length; i++) {
        if (t >= clashes[i] - 1.0 && t < clashes[i] + 1.1) {
          hs = applyHitstop(t, clashes[i], 0.067); // 4f hitstop on every clash!
          ci = i;
        }
      }
      const te = hs.tEff;
      const clT = clashes[ci];
      const rel = te - clT;
      const wind = smooth(invLerp(-0.95, -0.35, rel));
      const chop = easeInQuart(invLerp(-0.35, 0.0, rel));
      const rec = easeOutCubic(invLerp(0.0, 0.72, rel));
      const side = ci % 2 === 0 ? 1 : -1;

      gk.reset(te);
      gk.root.position.set(0, 0, -3.4);
      gk.torso.rotation.set(lerp(-0.18, 0.30, chop) * (1 - rec * 0.4), side * lerp(-0.38, 0.25, chop), 0);
      gk.armR.rotation.set(lerp(-2.25 * wind - 0.5, -0.82, chop), side * 0.22, 0.18);
      gk.elbowR.rotation.set(lerp(-0.45, -0.18, chop), 0, 0);

      const skid = rec * 0.95;
      const bx = side * 0.6 + hs.vib * 0.04;
      const bz = 2.0 + skid;
      briggs._curFace = 'briggs_grit';
      poseR15Stance(briggs, bx, bz, Math.PI - side * 0.18, {
        crouch: 0.34 + (rel >= 0 && rel < 0.4 ? 0.16 : 0),
        torsoPitch: 0.18 + (rel >= 0 ? -0.12 * (1 - rec) : 0),
        torsoYaw: -side * 0.28,
      });
      // Briggs raises gilded sword diagonally overhead/across chest to PHYSICALLY CATCH the cleaver!
      briggs.bones.upperArmR.rotation.set(-1.95 + rec * 0.35, -0.25, 0.42);
      briggs.bones.lowerArmR.rotation.set(-0.68, 0, 0);
      briggs.bones.upperArmL.rotation.set(-1.65, 0.45, -0.35);
      briggs.bones.lowerArmL.rotation.set(-0.92, 0, 0);
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [0.45, -0.35, 0.55]);

      const clashPt = V3(bx - side * 0.2, 4.15, bz - 0.75);
      const hdt = t - clT;
      if (hdt >= 0 && hdt < 0.38) {
        triggerImpactBurst(vfx, clashPt, hdt, camPos, 0xffe072, 1.85, 0.36);
        showSlashArc(vfx.briggsArc, clashPt, [0.3, 0.2, side * 0.85], 0.95, hdt, 0.22, 0xffe072);
      }

      const camSide = ci === 1 ? -5.8 : 5.8;
      camPos.set(camSide + hs.vib * 0.18, 3.6, 5.2);
      camTarget.set(bx * 0.5, 3.6, 0.2);
      fov = 50;
    } else {
      // Shots 08C & 08D (91..97s): INTENSE OVERHEAD BLADE-LOCK FORCING BRIGGS ONTO ONE BENT R15 KNEE!
      // Faces GK directly (ZERO teabagging facing away!), sword tip strictly >= +0.04m above stone!
      const dt = t - 91.0;
      const pressU = smooth(invLerp(0.0, 2.2, dt));
      const fightUp = Math.sin(clamp((dt - 2.2) / 3.4) * Math.PI) * 0.34;
      const standProg = clamp(1.0 - pressU * 0.88 + fightUp);
      const tremble = Math.sin(t * 44) * 0.035;

      gk.reset(t);
      gk.root.position.set(0, 0, -3.2);
      gk.torso.rotation.set(0.32 + (1 - standProg) * 0.16, 0.10, 0);
      gk.armR.rotation.set(-0.72 + (1 - standProg) * 0.22, 0.08, 0.08);
      gk.elbowR.rotation.set(-0.18, 0, 0);
      gk.jaw.rotation.x = 0.42;

      briggs._curFace = 'briggs_bruised';
      poseR15Kneel(briggs, 0.2, 2.2, Math.PI, standProg, {
        torsoPitch: 0.26 + (1 - standProg) * 0.22,
        headPitch: -0.34,
        tremble,
      });
      // Both arms trembling overhead locking the gilded sword horizontally against the pressing cleaver!
      briggs.bones.upperArmR.rotation.set(-2.05 + tremble * 2, -0.18, 0.45);
      briggs.bones.lowerArmR.rotation.set(-0.72, 0, 0);
      briggs.bones.upperArmL.rotation.set(-1.95 - tremble * 2, 0.42, -0.38);
      briggs.bones.lowerArmL.rotation.set(-0.88, 0, 0);
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [0.55, -0.45, 0.72]);

      // Continuous sparks spitting off the grinding blade-lock!
      if (Math.floor(t * 3) !== Math.floor((t - 0.18) * 3)) {
        triggerImpactBurst(vfx, V3(0.1, 3.6 + standProg * 0.7, 1.5), (t % 0.33), camPos, 0xffd258, 0.95, 0.30);
      }

      camPos.set(lerp(-6.4, -5.8, smooth(dt / 6.0)) + tremble * 1.2, lerp(3.2, 2.9, smooth(dt / 6.0)), lerp(1.2, 1.8, smooth(dt / 6.0)));
      camTarget.set(0.2, 2.7 + standProg * 0.4, 2.0);
      fov = 50;
    }
  }

  // ==========================================================================
  // SCENE 09 (97.0 – 110.0s): BOOT SLIP -> HORIZONTAL SWEEP -> MID-FRAME SNAP -> PILLAR SLAM!
  // ==========================================================================
  else if (t < 110.0) {
    sets[2].visible = true;
    scene.background.setHex(0x16070a);
    lights.warm.intensity = 3.8;
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    const hs = applyHitstop(t, 102.60, 0.083); // 5-frame hard hitstop on guard-smash & sword snap!
    const te = hs.tEff;
    if (t >= 102.60 && t < 102.66) impactFlash = 2;

    gk.reset(te);
    gk.root.position.set(-0.6, 0, -2.8);
    briggs.root.visible = true;

    if (te < 100.2) {
      // Shot 09A-1 (97..100.2s): Tight low insert of Briggs's boot heel SLIPPING on loose basalt -> stumble!
      const slipU = easeInCubic(invLerp(97.6, 98.8, te));
      const stumbU = smooth(invLerp(98.8, 100.2, te));
      briggs._curFace = 'briggs_shock';
      poseR15Stance(briggs, lerp(0.0, -0.8, stumbU), lerp(2.2, 2.6, slipU), Math.PI, {
        crouch: 0.28 + stumbU * 0.22,
        footROff: [slipU * 0.55, -0.25 - slipU * 0.65],
        torsoPitch: -0.18 * slipU,
        torsoRoll: -0.22 * stumbU,
      });
      briggs.bones.upperArmR.rotation.set(-1.1, 0, 0.35);
      briggs.bones.lowerArmR.rotation.set(-0.5, 0, 0);
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [0.15, 0, 0]);
      if (te >= 97.9 && te < 98.8) triggerImpactBurst(vfx, V3(0.55, 0.14, 2.8), te - 97.9, camPos, 0xffaa44, 0.75, 0.32);

      // GK winds up colossal horizontal sweep!
      const wind = smooth(invLerp(98.5, 100.2, te));
      gk.torso.rotation.y = -0.88 * wind;
      gk.armR.rotation.set(-1.35 * wind, -0.65 * wind, 0.85 * wind);
      gk.elbowR.rotation.set(-0.22, 0, 0);

      if (t < 99.1) {
        // Low boot-slip insert!
        camPos.set(3.2, 1.15, 4.6);
        camTarget.set(0.3, 0.75, 2.4);
        fov = 44;
      } else {
        camPos.set(4.8, 4.4, 7.6);
        camTarget.set(-0.4, 3.8, -0.5);
        fov = 52;
      }
    } else if (te < 102.60) {
      // Shot 09B (100.2..102.60s): Front-side hero angle of horizontal cleaver sweep smashing into Briggs's guard!
      const sw = easeInQuart(invLerp(101.6, 102.60, te));
      gk.torso.rotation.y = lerp(-0.88, 0.55, sw);
      gk.armR.rotation.set(-1.35, lerp(-0.65, 0.45, sw), 0.78);
      gk.elbowR.rotation.set(-0.18, 0, 0);
      showSlashArc(vfx.bossArc, V3(-0.4, 3.2, 1.2), [0.15, lerp(-0.9, 0.6, sw), 0.12], 1.1, te - 101.8, 0.75, 0xff5a28);

      briggs._curFace = 'briggs_terror';
      poseR15Stance(briggs, -0.8, 2.6, Math.PI - 0.25, { crouch: 0.36, torsoPitch: 0.10, torsoYaw: -0.25 });
      briggs.bones.upperArmR.rotation.set(-1.65, -0.22, 0.38);
      briggs.bones.lowerArmR.rotation.set(-0.62, 0, 0);
      mountTo(props.hunter_sword, briggs.bones.weaponMountR, [0, 0, 0], [0.35, -0.2, 0.45]);

      camPos.set(5.4, 3.5, 4.8);
      camTarget.set(-0.8, 3.2, 1.6);
      fov = 52;
    } else if (te < 104.10) {
      // Shot 09C (102.60..104.10s): MID-FRAME BLADE SNAP + SPINNING FOREGROUND TIP + BACK-FIRST FLIGHT TO PILLAR!
      // (ZERO inside-pillar clipping — stops at (-8.30, 8.30), dist=3.40m from pillar center, facing camera the whole way!)
      const dt = te - 102.60;
      const flyU = clamp(dt / 1.48);
      gk.torso.rotation.y = lerp(0.55, 0.92, easeOutCubic(clamp(dt / 0.45)));
      gk.armR.rotation.set(-1.25, 0.75, 0.62);

      // Gleaming snapped sword tip spins DRAMATICALLY ACROSS THE CAMERA FOREGROUND right on "his blade snapped cleanly"!
      const tipB = ballisticBounce(V3(-0.8, 3.6, 2.4), V3(-3.8, 4.4, 5.8), dt, 0.08, 19.0, 0.44);
      placeWorld(props.broken_sword_tip, scene, tipB.pos, [tipB.grounded ? 0 : dt * 14, dt * 8.5, tipB.grounded ? Math.PI * 0.5 : dt * 11], true);

      // Briggs flies BACK-FIRST (yaw = +0.78, chest & crushed gold pauldron & wincing face facing camera — ZERO snap-cut!)
      const bx = lerp(-0.8, -8.30, easeOutCubic(flyU));
      const bz = lerp(2.6, 8.30, easeOutCubic(flyU));
      const by = lerp(0.5, 1.55, flyU) + Math.sin(flyU * Math.PI) * 1.9;
      briggs.resetPose();
      briggs.root.position.set(bx, by, bz);
      briggs.root.rotation.set(lerp(-0.22, -0.06, flyU), 0.78, -0.28 * Math.sin(flyU * Math.PI));
      briggs.bones.upperTorso.rotation.set(-0.22 * (1 - flyU * 0.4), 0, 0);
      briggs.bones.upperArmL.rotation.set(-1.45, 0.35, -0.55);
      briggs.bones.lowerArmL.rotation.set(-0.75, 0, 0);
      briggs.bones.upperArmR.rotation.set(-1.35, -0.25, 0.55);
      briggs.bones.lowerArmR.rotation.set(-0.65, 0, 0);
      briggs.bones.upperLegL.rotation.set(-0.72, 0, -0.15);
      briggs.bones.lowerLegL.rotation.set(1.05, 0, 0);
      briggs.bones.upperLegR.rotation.set(-0.55, 0, 0.15);
      briggs.bones.lowerLegR.rotation.set(0.85, 0, 0);
      briggs._curFace = 'briggs_flinch';
      mountTo(props.broken_sword_hilt, briggs.bones.weaponMountR, [0, 0, 0], [0.18, 0, 0]);

      triggerImpactBurst(vfx, V3(-0.8, 3.4, 2.4), dt, camPos, 0xffd658, 1.85, 0.40);
      if (te >= 103.98) {
        triggerImpactBurst(vfx, V3(-8.8, 2.8, 8.8), te - 103.98, camPos, 0xffaa58, 1.65, 0.38);
        showDebrisBurst(setRefs.arenaShards, V3(-8.8, 2.8, 8.8), te - 103.98, 6.0, 0.85);
        showSmokeRing(vfx, V3(-8.7, 1.6, 8.7), te - 103.98, 1.8, 2.8, 0.95, 0x3a3230, 6);
      }

      const camU = smooth(flyU);
      const shk = (dt < 0.32 || te >= 103.98) ? Math.sin(t * 80) * 0.20 : 0;
      camPos.set(lerp(4.2, -1.6, camU) + shk, lerp(3.4, 3.2, camU), lerp(6.8, 14.2, camU));
      camTarget.set(lerp(bx, -8.0, camU * 0.5), lerp(3.1, 2.4, camU), lerp(bz, 8.2, camU * 0.5));
      fov = 52;
    } else {
      // Shots 09D & 09E (104.10..110.0s): CONTINUOUS SLIDE DOWN CRACKED PILLAR FACE -> BREATHING SLUMP -> PUSH UP!
      // Strict pillar clearance: (-8.30, 0, 8.30) -> dist to (-10.8, 10.6) = 3.40m (ZERO clipping, ZERO teleport cut!)
      const dt = t - 104.10;
      const slideU = smooth(clamp(dt / 0.85));
      const tremble = Math.sin(t * 36) * 0.025;
      let stand = 0.0;
      if (dt < 1.8) stand = 0.0;
      else if (dt < 4.0) stand = smooth((dt - 1.8) / 2.2) * 0.62;
      else stand = lerp(0.62, 0.06, easeOutCubic(clamp((dt - 4.0) / 0.85)));

      briggs._curFace = dt < 4.5 ? 'briggs_flinch' : 'briggs_bruised';
      // Continuous vertical slide down the cracked pillar (y: 1.55 -> 0.0) into shuddering breathing slump!
      const slideY = lerp(1.55, 0.0, easeOutCubic(slideU));
      poseR15Kneel(briggs, -8.30, 8.30, 0.78, stand, {
        floorY: slideY,
        torsoPitch: lerp(-0.14, 0.34, slideU) - stand * 0.14 + Math.sin(t * 4.8) * 0.055,
        headPitch: lerp(-0.10, 0.24, slideU) - stand * 0.26 + Math.sin(t * 3.2) * 0.04,
        tremble,
      });
      // Left hand clutches visibly crushed gold pauldron; right hand grips jagged broken hilt!
      briggs.bones.upperArmL.rotation.set(-1.15, 0.55, -0.35);
      briggs.bones.lowerArmL.rotation.set(-1.15, 0, 0);
      briggs.bones.upperArmR.rotation.set(-0.78 - stand * 0.42, 0, 0.22);
      briggs.bones.lowerArmR.rotation.set(-0.55, 0, 0);
      mountTo(props.broken_sword_hilt, briggs.bones.weaponMountR, [0, 0, 0], [0.22, 0, 0]);

      // Broken blade tip continues bouncing & settles visibly right in the lower foreground!
      const tipB = ballisticBounce(V3(-0.8, 3.6, 2.4), V3(-3.8, 4.4, 5.8), dt + 1.50, 0.08, 19.0, 0.44);
      placeWorld(props.broken_sword_tip, scene, tipB.pos, [tipB.grounded ? 0 : (dt + 1.5) * 14, (dt + 1.5) * 8.5, tipB.grounded ? Math.PI * 0.5 : (dt + 1.5) * 11], true);
      // Shards stay settled on stone for full 6s (NEVER pop out of existence mid-shot!)
      showDebrisBurst(setRefs.arenaShards, V3(-8.8, 2.8, 8.8), dt + 0.12, 6.0, 0.85);
      showSmokeRing(vfx, V3(-8.7, 1.4, 8.7), dt + 0.12, 2.4, 3.0, 0.95, 0x3a3230, 6);

      camPos.set(lerp(-1.6, -2.6, smooth(clamp(dt / 4.5))), lerp(3.2, 2.8, smooth(clamp(dt / 4.5))), lerp(14.2, 13.0, smooth(clamp(dt / 4.5))));
      camTarget.set(-8.15, lerp(2.5, 1.9, slideU) + stand * 0.4, 8.20);
      fov = 50;
    }
  }

  // ==========================================================================
  // SCENE 10 (110.0 – 120.0s): STRUGGLE TO STAND + FOOTSTEP COLLAPSE -> LOOMING FINAL BLOW!
  // ==========================================================================
  else if (t < 120.0) {
    sets[2].visible = true;
    scene.background.setHex(0x14060a);
    lights.warm.intensity = 3.2;
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    briggs.root.visible = true;
    gk.reset(t);

    // GK ACTUALLY STALKS FORWARD with heavy knee-bending strides (`z = -2.4 -> +4.2`, ZERO sliding statue!)
    const walkU = smooth(invLerp(110.0, 115.6, t));
    const gkX = lerp(-1.2, -5.0, walkU);
    const gkZ = lerp(-2.4, 4.4, walkU);
    gk.root.position.set(gkX, 0, gkZ);
    gk.root.rotation.y = -0.68; // Facing straight toward Briggs at `(-8.8, 8.8)`!
    if (t < 115.6) gk.applyStride(t * 2.8, 0.85);

    if (t < 115.0) {
      // Shot 10A (110..115s): Unobstructed `+X` flank wide-medium (FULL head + body + hilt, ZERO pillar clipping!)
      const dt = t - 110.0;
      const tremble = Math.sin(t * 38) * 0.025;
      let stand = 0;
      if (dt < 2.3) stand = smooth(dt / 2.3) * 0.72; // Plants boot & fights to stand up!
      else if (dt < 3.1) stand = lerp(0.72, 0.04, easeOutCubic((dt - 2.3) / 0.8)); // Knee buckles on GK footstep!
      else stand = 0.04;

      // Stay strictly >= 3.30m away from ImpactPillar `(-10.8, 10.6)` (continuous from Sc 09D (-8.30, 8.30), ZERO clipping!)
      const bx = lerp(-8.30, -8.35, smooth(invLerp(2.3, 4.8, dt)));
      const bz = lerp(8.30, 8.35, smooth(invLerp(2.3, 4.8, dt)));
      briggs._curFace = dt < 2.3 ? 'briggs_bruised' : 'briggs_terror';
      poseR15Kneel(briggs, bx, bz, 2.35, stand, {
        torsoPitch: dt < 2.3 ? 0.34 - stand * 0.16 : 0.10,
        headPitch: -0.34, // Looking UP in dread toward approaching giant!
        tremble,
      });
      briggs.bones.upperArmR.rotation.set(-0.92 - stand * 0.35, 0.15, 0.22);
      briggs.bones.lowerArmR.rotation.set(-0.65, 0, 0);
      briggs.bones.upperArmL.rotation.set(-1.12, 0.25, -0.32);
      briggs.bones.lowerArmL.rotation.set(-0.55, 0, 0);
      mountTo(props.broken_sword_hilt, briggs.bones.weaponMountR, [0, 0, 0], [0.22, 0, 0]);

      // Footstep floor tremor & dust puff right at dt=2.30s!
      const footShake = (dt >= 2.30 && dt < 2.75) ? Math.sin(t * 78) * 0.24 * (1 - (dt - 2.30) / 0.45) : 0;
      if (dt >= 2.30 && dt < 3.3) showSmokeRing(vfx, V3(bx + 1.2, 0.15, bz - 1.2), dt - 2.30, 1.0, 2.2, 0.75, 0x362e2c, 6);

      // Clean generous distance (`~6.2m` away) so top of Briggs's head & broken hilt are 100% framed!
      camPos.set(-3.2 + footShake, 3.35 + Math.abs(footShake) * 0.4, 11.4);
      camTarget.set(bx, 2.25 + stand * 0.45, bz);
      fov = 50;
    } else {
      // Shot 10B (115..120s): Worm's-eye hero low angle — ENTIRE two-handed overhead cleaver raise inside frame!
      const dt = t - 115.0;
      const raise = smooth(invLerp(0.0, 3.6, dt));
      const tension = Math.sin(t * 22) * 0.025 * raise;
      gk.torso.rotation.set(-0.18 * raise, 0.08 * Math.sin(t * 2.5), tension);
      gk.head.rotation.set(0.22, 0, 0); // Glaring straight down at Briggs!
      gk.jaw.rotation.x = 0.28 + 0.22 * raise;
      gk.armR.rotation.set(lerp(-0.65, -2.65, raise) + tension, 0.12, 0.18);
      gk.elbowR.rotation.set(-0.35, 0, 0);
      gk.armL.rotation.set(lerp(-0.45, -2.35, raise) - tension, -0.15, -0.22);
      gk.elbowL.rotation.set(-0.42, 0, 0);

      briggs._curFace = 'briggs_terror';
      poseR15Kneel(briggs, -8.35, 8.35, 2.35, 0.04, { headPitch: -0.45 });
      mountTo(props.broken_sword_hilt, briggs.bones.weaponMountR, [0, 0, 0], [0.22, 0, 0]);

      // Dramatic wide low worm's-eye angle keeping tusks + FULL overhead cleaver cleanly in upper frame!
      camPos.set(-9.4, 1.85, 11.4);
      camTarget.set(gkX, lerp(8.4, 11.8, raise), gkZ);
      fov = 60;
    }
  }

  // ==========================================================================
  // SCENE 11 & 12 (120.0 – 137.0s): STEAM-HISS CAPSULE SIT-UP -> GOLDEN PALM QI -> SIREN -> WINDOW SPRINT!
  // ==========================================================================
  else if (t < 137.0) {
    sets[3].visible = true;
    scene.background.setHex(0x070a14);
    gary.root.visible = true;

    // Place sleek hydraulic capsule cleanly centered in dressed enclosed bedroom
    placeWorld(props.game_capsule, scene, V3(0.0, 0.0, -0.8), [0, 0, 0], true);
    const lidOpen = smooth(invLerp(120.7, 122.0, t));
    if (props.capsuleLid) props.capsuleLid.rotation.set(0, 0, lidOpen * 1.48);

    // Lighting transitions from cool quiet cyan (Sc 11) -> sweeping crimson sirens (Sc 12)!
    if (t < 131.0) {
      lights.hemi.color.setHex(0x283856);
      lights.hemi.intensity = 0.65;
      lights.key.color.setHex(0x98c4ff);
      lights.key.intensity = 0.85;
      lights.cold.color.setHex(0x38d0ff);
      lights.cold.intensity = 2.8;
      lights.cold.position.set(0.0, 2.2, -0.8);
      setRefs.aptWindowMat.color.setHex(0x16345c);
      setRefs.aptWindowMat.emissive.setHex(0x163868);
      setRefs.aptWindowMat.emissiveIntensity = 0.8;
      setRefs.sirenBeam.visible = false;
    } else {
      const pulse = 0.5 + 0.5 * Math.sin((t - 131.0) * 8.5);
      lights.hemi.color.setHex(0x4a1822);
      lights.hemi.intensity = 0.65;
      lights.key.color.setHex(0xff5264);
      lights.key.intensity = 0.9 + pulse * 1.4;
      lights.accent.color.setHex(0xff1e34);
      lights.accent.intensity = 2.8 + pulse * 3.8;
      lights.accent.position.set(7.6, 4.6, Math.sin(t * 4.5) * 2.4);
      setRefs.aptWindowMat.color.setHex(0xff2840);
      setRefs.aptWindowMat.emissive.setHex(0xff1c34);
      setRefs.aptWindowMat.emissiveIntensity = 1.6 + pulse * 1.8;
      setRefs.sirenBeam.visible = true;
      setRefs.sirenBeam.rotation.y = Math.sin(t * 4.2) * 0.35;
      setRefs.sirenBeamMat.opacity = 0.22 + pulse * 0.28;
    }

    if (t < 125.0) {
      // Shot 11A (120..125s): Synced pressurized steam hiss -> Gary sits up, braces rim & steps out onto floor!
      const dt = t - 120.0;
      if (dt >= 0.7 && dt < 2.6) {
        showSmokeRing(vfx, V3(0.0, 1.45, -0.8), dt - 0.7, 1.9, 1.8, 0.36, 0xb8e6ff, 6);
      }
      gary._curFace = dt < 2.2 ? 'hero_closed' : 'hero_soften';
      if (dt < 2.6) {
        // Sitting up inside capsule with bent R15 torso & hand bracing rim (ZERO floating plank!)
        const sitU = smooth(invLerp(1.2, 2.6, dt));
        gary.resetPose();
        gary.root.position.set(0.0, lerp(0.88, 1.05, sitU), -1.0);
        gary.root.rotation.set(lerp(-Math.PI * 0.48, -0.05, sitU), 0.35 * sitU, 0);
        gary.bones.upperTorso.rotation.set(0.22 * sitU, 0, 0);
        gary.bones.upperLegL.rotation.set(-1.35 * sitU, 0, 0);
        gary.bones.lowerLegL.rotation.set(1.25 * sitU, 0, 0);
        gary.bones.upperLegR.rotation.set(-1.25 * sitU, 0, 0);
        gary.bones.lowerLegR.rotation.set(1.15 * sitU, 0, 0);
        gary.bones.upperArmR.rotation.set(-0.65 * sitU, 0, 0.35 * sitU);
        gary.bones.lowerArmR.rotation.set(-0.55 * sitU, 0, 0);
      } else {
        // Steps smoothly out onto wooden bedroom floor at `(2.4, 0, 0.6)` facing camera!
        const outU = smooth(invLerp(2.6, 4.6, dt));
        poseR15Stance(gary, lerp(1.5, 2.4, outU), lerp(-0.4, 0.8, outU), lerp(0.8, -0.25, outU), {
          crouch: lerp(0.32, 0.08, outU) + breath(0),
          torsoPitch: lerp(0.18, 0.04, outU),
          headPitch: lerp(0.12, 0.0, outU),
        });
      }
      const camU = smooth(dt / 5.0);
      camPos.set(lerp(4.6, 4.2, camU), lerp(3.4, 3.6, camU), lerp(3.6, 5.2, camU));
      camTarget.set(lerp(0.2, 1.8, camU), lerp(2.2, 3.2, camU), lerp(-0.8, 0.2, camU));
      fov = 50;
    } else if (t < 131.0) {
      // Shot 11B (125..131s): CENTERED HERO RAISED-PALM HELICAL GOLDEN MOUNT HUA QI VORTEX!
      // Both Gary's face (left-center) AND his raised open palm + swirling golden Qi + petals (right-center)
      // sit dead inside frame with warm golden Qi lighting bathing his face & continuous living animation!
      const dt = t - 125.0;
      const liftU = smooth(invLerp(0.15, 1.45, dt));
      const qiIn = smooth(invLerp(0.35, 1.55, dt));
      const clench = smooth(invLerp(4.6, 5.6, dt));
      const qiAlpha = qiIn * (1 - clench);
      const sway = Math.sin(dt * 2.1) * 0.04;

      gary._curFace = dt < 1.1 ? 'hero_soften' : 'hero_calm';
      poseR15Stance(gary, 2.2, 0.8, -0.34, {
        crouch: 0.08 + breath(0) + sway * 0.4,
        torsoPitch: 0.04 - liftU * 0.06 + sway * 0.4,
        torsoYaw: 0.24 - clench * 0.12,
        headPitch: 0.14 * liftU * (1 - clench * 0.7) + Math.sin(dt * 1.7) * 0.03,
        headYaw: 0.22 * liftU * (1 - clench * 0.5),
      });
      // Raise RIGHT arm (`+X` side) cleanly UP & RIGHT OF FACE so Gary's glowing golden eyes & smirk
      // sit clear at left-center while the golden Helical Qi Vortex spirals safely inside frame beside his cheek!
      const armLift = lerp(-0.35, -1.16, liftU) + Math.sin(dt * 2.6) * 0.05;
      gary.bones.upperArmR.rotation.set(armLift, -0.04, 0.08);
      gary.bones.lowerArmR.rotation.set(lerp(-0.45, -0.80, liftU) - clench * 0.42, 0, 0);
      gary.bones.handR.rotation.set(0.55 * (1 - clench), 0, 0);
      // Left arm poised gently with slight breathing motion (never dead stiff!)
      gary.bones.upperArmL.rotation.set(-0.24 + sway, 0.08, -0.18 - sway * 0.5);
      gary.bones.lowerArmL.rotation.set(-0.46 + sway, 0, 0);
      gary.root.updateMatrixWorld(true);
      gary.bones.weaponMountR.getWorldPosition(_vA);
      _vA.y += 0.22;

      showPalmQi(vfx, _vA, t, 0.78 + 0.16 * qiIn + 0.05 * Math.sin(t * 7.5), qiAlpha);
      // Rich warm golden Mount Hua point light bathing Gary's face, chin, eyes & jacket!
      lights.warm.color.setHex(0xffa820);
      lights.warm.intensity = 6.2 * qiAlpha;
      lights.warm.position.copy(_vA).add(V3(-0.25, 0.25, 0.45));
      lights.key.color.setHex(qiAlpha > 0.2 ? 0xffd288 : 0x98c4ff);
      lights.key.intensity = 0.85 + 0.75 * qiAlpha;

      setRefs.aptSyncPanel.mesh.visible = dt > 0.6 && dt < 4.8;
      setRefs.aptSyncPanel.mat.opacity = 0.78 * smooth(invLerp(0.6, 1.2, dt)) * (1 - smooth(invLerp(4.2, 4.8, dt)));

      // Smooth heroic dolly-in framing BOTH Gary's face (left-center) AND raised glowing Palm Qi (right-center)!
      const dU = smooth(dt / 6.0);
      camPos.set(lerp(4.05, 3.65, dU) + Math.sin(dt * 0.9) * 0.14, lerp(3.85, 3.92, dU), lerp(7.45, 6.45, dU));
      camTarget.set(lerp(2.78, 2.86, dU), lerp(3.65, 3.72, dU), 1.15);
      fov = 50;
    } else if (t < 134.0) {
      // Shot 12A (131..134s): Red sirens light his face -> fierce golden eye flare & smooth turn toward window!
      const dt = t - 131.0;
      const turn = smooth(invLerp(0.8, 2.4, dt));
      gary._curFace = dt < 0.7 ? 'hero_calm' : 'hero_glow_eyes';
      poseR15Stance(gary, 2.2, 0.8, lerp(-0.28, Math.PI * 0.48, turn), {
        crouch: 0.10 + turn * 0.16,
        torsoPitch: 0.06 + turn * 0.14,
        headYaw: lerp(0.18, 0.0, turn),
      });
      gary.bones.upperArmR.rotation.set(-0.35, 0, 0.18);
      gary.bones.lowerArmR.rotation.set(-0.65, 0, 0);
      camPos.set(lerp(1.2, 0.4, turn), 3.9, lerp(4.2, 4.8, turn));
      camTarget.set(2.4, 3.85, 0.8);
      fov = 42;
    } else {
      // Shot 12B (134..137s): Explosive crouch-sprint launch DIRECTLY OUT THE OPEN WINDOW (`x = 2.2 -> 8.6`)!
      const dt = t - 134.0;
      gary._curFace = 'hero_battle';
      if (dt < 0.65) {
        const coil = smooth(dt / 0.65);
        poseR15Stance(gary, 2.2, 0.8, Math.PI * 0.5, { crouch: 0.18 + coil * 0.52, torsoPitch: 0.22 + coil * 0.36 });
      } else {
        const sU = easeInCubic(clamp((dt - 0.65) / 1.75));
        const gx = lerp(2.2, 9.2, sU);
        const gy = sU > 0.55 ? Math.sin(clamp((sU - 0.55) / 0.45) * Math.PI) * 2.2 : 0;
        if (gy < 0.15) {
          poseR15Stride(gary, gx, lerp(0.8, 0.0, sU), Math.PI * 0.5, dt * 13.5, { crouch: 0.36, leanFwd: 0.42, strideLen: 0.90 });
        } else {
          // Vaulting cleanly OUT through the open right window frame!
          gary.resetPose();
          gary.root.position.set(gx, gy + 0.9, 0.0);
          gary.root.rotation.set(0, Math.PI * 0.5, 0);
          gary.bones.upperTorso.rotation.set(0.45, 0, 0);
          gary.bones.upperLegL.rotation.set(-1.1, 0, 0);
          gary.bones.lowerLegL.rotation.set(1.5, 0, 0);
          gary.bones.upperLegR.rotation.set(-0.4, 0, 0);
          gary.bones.lowerLegR.rotation.set(1.1, 0, 0);
          gary.bones.upperArmR.rotation.set(-1.4, 0, 0.2);
        }
        showSlashArc(vfx.smearRibbons[0], V3(gx - 0.8, 2.8 + gy, 0.0), [0.1, 0, 0.15], 1.2, (dt - 0.65) % 0.6, 0.55, 0x38ecff);
      }
      camPos.set(-1.6, 3.6, 5.4);
      camTarget.set(lerp(2.4, 7.8, smooth(dt / 2.6)), 3.6, 0.2);
      fov = 52;
    }
  }

  // ==========================================================================
  // SCENE 13 (137.0 – 145.0s): CLEAVER PLUNGE -> 620ms SILENCE -> BLINDING CYAN FLASH BAREHANDED CATCH!
  // ==========================================================================
  else if (t < 145.0) {
    sets[2].visible = true;
    scene.background.setHex(0x10070c);
    lights.warm.intensity = 3.2;
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    // BRIGGS STAYS VISIBLY SPRAWLED BEHIND GARY FOR 100% CONTINUITY (NEVER VANISHES!)
    briggs.root.visible = true;
    briggs._curFace = t < 141.0 ? 'briggs_terror' : 'briggs_stunned';
    poseR15Kneel(briggs, -8.30, 8.30, 2.35, 0.04, {
      torsoPitch: t < 141.0 ? -0.15 : 0.08,
      headPitch: -0.42,
    });
    briggs.bones.upperArmR.rotation.set(t < 141.0 ? -1.95 : -0.95, 0.25, 0.22);
    briggs.bones.lowerArmR.rotation.set(-0.85, 0, 0);
    mountTo(props.broken_sword_hilt, briggs.bones.weaponMountR, [0, 0, 0], [0.22, 0, 0]);

    const hs = applyHitstop(t, 141.00, 0.083); // 5f hitstop on exact 141.00s catch!
    const te = hs.tEff;
    if (t >= 141.00 && t < 141.06) impactFlash = 2; // Warm golden anime hit-punch!

    gk.reset(te);
    // Positioned so 1.0x notched cleaver plunges directly in front of Briggs at (-8.30, 8.30)!
    gk.root.position.set(-4.0, 0, -1.2);
    gk.root.rotation.y = -0.56;

    if (t < 140.38) {
      // Shot 13A (137.0..140.38s): Cleaver plunges relentlessly toward Briggs!
      const dropU = easeInQuart(invLerp(137.4, 140.38, t));
      gk.torso.rotation.set(lerp(-0.22, 0.34, dropU), 0, 0);
      gk.armR.rotation.set(lerp(-2.65, -0.96, dropU), 0.10, 0.12);
      gk.elbowR.rotation.set(-0.22, 0, 0);
      gk.jaw.rotation.x = 0.55;
      camPos.set(-1.6, 3.2, 13.4);
      camTarget.set(lerp(-5.4, -7.0, dropU), lerp(6.2, 3.4, dropU), lerp(3.4, 7.0, dropU));
      fov = 52;
    } else if (t < 141.00) {
      // Shot 13B (140.38..141.00s): 620ms HARD SILENCE — unobstructed crisp shot of giant blade inches above Briggs!
      const u = (t - 140.38) / 0.62;
      gk.torso.rotation.set(0.34 + u * 0.04, 0, 0);
      gk.armR.rotation.set(-0.96 + u * 0.08, 0.10, 0.12);
      gk.elbowR.rotation.set(-0.22, 0, 0);
      camPos.set(lerp(-2.2, -2.6, u), 3.0, lerp(12.8, 12.2, u));
      camTarget.set(-7.6, 2.8, 7.6);
      fov = 46;
    } else {
      // Shots 13C & 13D (141.00..145.0s): WIDE FRONT-SIDE HERO SHOT OF CYAN FLASH + 3 R15 GHOSTS + TWO-HANDED CATCH!
      const dt = te - 141.00;
      const tremble = dt < 1.2 ? Math.sin(t * 58) * 0.03 * (1 - dt / 1.2) : 0;
      gk.torso.rotation.set(0.38 - clamp(dt / 0.8) * 0.10, 0, tremble);
      gk.head.rotation.set(0.18, 0, 0);
      gk.jaw.rotation.x = 0.58; // Shocked wide-open jaw!
      gk.armR.rotation.set(-0.88 + tremble * 2, 0.10, 0.12);
      gk.elbowR.rotation.set(-0.22, 0, 0);
      gk.root.updateMatrixWorld(true);

      // Compute exact world position of `Cleaver_CatchSocket` on the 1.0x notched cleaver!
      const catchWorld = new T.Vector3();
      if (props.cleaverCatchSocket) props.cleaverCatchSocket.getWorldPosition(catchWorld);
      else catchWorld.set(-7.2, 3.85, 7.4);

      gary.root.visible = true;
      gary._curFace = 'hero_battle';
      // Wide dynamic bent-knee R15 barehanded catch stance directly beneath the full 1.0x cleaver edge!
      const garyX = catchWorld.x - 0.10;
      const garyZ = catchWorld.z + 0.55;
      // Continuous physical weight-absorption brace + slight recoil heave (ZERO 1s statue freeze!)
      const sinkAbsorb = 0.34 + 0.22 * Math.exp(-dt * 3.8) + 0.04 * Math.sin(dt * 4.5);
      poseR15Stance(gary, garyX, garyZ, 2.52, {
        crouch: sinkAbsorb,
        stanceW: 0.78,
        torsoPitch: 0.16 + 0.08 * Math.exp(-dt * 4.0),
        torsoYaw: -0.22 + 0.05 * Math.sin(dt * 3.2),
        headPitch: -0.24,
      });
      // BOTH hands actively catch/brace the massive notched cleaver blade edge!
      solveR15ArmIK(gary, 'R', catchWorld, V3(0.45, -0.35, -0.55));
      solveR15ArmIK(gary, 'L', catchWorld.clone().add(V3(-0.35, -0.25, 0.12)), V3(-0.45, -0.35, -0.45));

      // SLEEK CYAN FLASH SPEED-RIBBONS + 3 TRANSLUCENT R15 GHOSTS TRAILING CLEANLY BEHIND GARY (NEVER BETWEEN CAMERA & GARY!)
      if (dt < 0.72) {
        const ca = vfx.cyanArrival;
        ca.group.visible = true;
        ca.group.position.set(garyX, 0, garyZ);
        const fade = Math.max(0, 1 - smooth(invLerp(0.18, 0.72, dt)));
        for (let si = 0; si < ca.streakMats.length; si++) {
          ca.streakMats[si].opacity = (si === 1 ? 0.62 : 0.48) * fade;
        }
        for (let i = 0; i < ca.ghosts.length; i++) {
          const g = ca.ghosts[i];
          // Trail behind/left-back along (-X, +Z) away from the (+X, +Z) camera -> 100% unobstructed view of Gary's barehanded catch!
          const sp = (i + 1) * 1.45 * (1 - clamp(dt * 0.35));
          g.group.position.set(-sp * 0.45, 0.08 * i, sp * 1.25);
          g.group.rotation.y = 2.52;
          g.mat.opacity = Math.max(0, (0.34 - i * 0.09) * fade);
        }
      }
      lights.cold.color.setHex(0x28e8ff);
      lights.cold.intensity = dt < 1.3 ? 5.2 * (1 - dt / 1.3) : 1.4;
      lights.cold.position.copy(catchWorld);

      triggerImpactBurst(vfx, catchWorld, dt, camPos, 0x52f2ff, 2.0, 0.55);
      // Smoothly fading thin outer cyan floor shockwave ring (ZERO 1-frame pop!)
      if (dt < 1.05) {
        const ru = dt / 1.05;
        vfx.shockRing.mesh.visible = true;
        vfx.shockRing.mesh.position.set(garyX, 0.16, garyZ);
        vfx.shockRing.mesh.rotation.set(-Math.PI * 0.5, 0, 0);
        vfx.shockRing.mesh.scale.setScalar(0.85 + easeOutCubic(ru) * 3.6);
        vfx.shockRing.mat.color.setHex(0x28e8ff);
        vfx.shockRing.mat.opacity = 0.88 * Math.sin(ru * Math.PI) ** 0.65;
      }
      showSmokeRing(vfx, V3(garyX, 0.25, garyZ), dt, 1.4, 3.2, 0.85, 0x38444e, 6);

      if (t < 142.6) {
        // TRUE WIDE 3/4 FRONT-SIDE HERO SHOT anchored dynamically to `catchWorld`!
        // Frames full Goblin King (right), FULL 1.0x Cleaver stopped in Gary's bare hands (center),
        // injured Briggs visibly behind Gary (left), AND all 3 translucent cyan R15 ghosts trailing from right!
        const shk = dt < 0.35 ? Math.sin(t * 86) * 0.16 * (1 - dt / 0.35) : 0;
        const pu = smooth(clamp(dt / 1.6));
        camPos.set(
          catchWorld.x + lerp(9.4, 8.2, pu) + shk,
          lerp(4.4, 4.0, pu) + shk * 0.3,
          catchWorld.z + lerp(6.8, 5.8, pu),
        );
        camTarget.set(
          catchWorld.x + lerp(0.1, -0.2, pu),
          lerp(3.8, 3.6, pu),
          catchWorld.z + lerp(-0.4, 0.0, pu),
        );
        fov = 56;
      } else {
        // Dynamic circling hero push-in (ZERO 2s statue freeze!)
        const cu = smooth((t - 142.6) / 2.4);
        const ang = lerp(0.95, 0.35, cu);
        camPos.set(garyX + Math.sin(ang) * 8.4, lerp(4.0, 4.8, cu), garyZ + Math.cos(ang) * 8.4);
        camTarget.set(lerp(catchWorld.x, -4.8, cu), lerp(3.9, 5.4, cu), lerp(catchWorld.z, 3.0, cu));
        fov = 52;
      }
    }
  }

  // ==========================================================================
  // SCENE 14 (145.0 – 154.0s): BLADE VAULT -> SHOULDER SPRINT -> PLUM-BLOSSOM CROWN KICK -> BACKFLIP LANDING!
  // ==========================================================================
  else if (t < 154.0) {
    sets[2].visible = true;
    scene.background.setHex(0x100810);
    lights.warm.intensity = 3.0;
    lights.cold.color.setHex(0x42e8ff);
    lights.cold.intensity = 2.6;
    setRefs.plumPetals.visible = t >= 149.4;
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    const kickHitT = cues.crownKick || 149.55; // Synced strictly to "sending the crown flying!"
    const hs = applyHitstop(t, kickHitT, 0.067); // 4-frame hitstop on exact heel-to-crown impact!
    const te = hs.tEff;
    if (t >= kickHitT && t < kickHitT + 0.05) impactFlash = 2;

    gk.reset(te);
    gk.root.position.set(0, 0, -2.2);
    gk.root.rotation.y = 0.0;
    gk.armR.rotation.set(-0.92, 0.14, 0.14);
    gk.elbowR.rotation.set(-0.34, 0, 0);
    // GK actively tracks Gary climbing & tries to swat him (NEVER a frozen statue!)
    if (te < kickHitT) {
      const track = smooth(invLerp(145.5, kickHitT, te));
      gk.head.rotation.set(lerp(0.28, -0.05, track), lerp(0.45, -0.35, track), 0);
      gk.armL.rotation.set(-1.35 * track, 0.35 * track, -0.45);
      gk.elbowL.rotation.set(-0.75 * track, 0, 0);
    } else {
      // Violent head whip sideways + continuous enraged stagger clutching brow (ZERO 0.5s dead freeze!)
      const kdt = te - kickHitT;
      const whip = Math.sin(clamp(kdt / 0.55) * Math.PI) + 0.42 * clamp(kdt / 0.55);
      const rageShake = Math.sin(t * 14) * 0.08 * clamp(kdt / 0.4);
      gk.torso.rotation.set(-0.20 * whip + rageShake * 0.4, -0.38 * whip + rageShake, -0.14 * whip);
      gk.head.rotation.set(-0.34 * whip + Math.sin(t * 8) * 0.08, -0.78 * whip + rageShake * 1.4, -0.22 * whip);
      gk.jaw.rotation.x = 0.78 + 0.12 * Math.sin(t * 22);
      gk.armL.rotation.set(-1.65 * clamp(kdt / 0.5), 0.55, -0.35);
      gk.elbowL.rotation.set(-1.05 * clamp(kdt / 0.5), 0, 0);
      gk.crownPivot.visible = false; // Crown physically flies off!
    }
    gk.root.updateMatrixWorld(true);

    // Loose Spiked Iron Crown launches cleanly into the lower-left floor zone so we WATCH IT BOUNCE TWICE!
    let crownBouncePos = V3(-3.4, 0.10, 3.6);
    if (te >= kickHitT) {
      const cdt = te - kickHitT;
      const c0 = V3(0.0, 12.0, -1.6);
      const cb = ballisticBounce(c0, V3(-3.8, 2.2, 5.4), cdt, 0.10, 26.0, 0.48, 0.72);
      crownBouncePos = cb.pos;
      placeWorld(props.goblin_crown_loose, scene, cb.pos, [cdt * 9.5, cdt * 12.0, cdt * 6.5], true);
      if (cb.bounces > 0 && cdt < 1.65) {
        triggerImpactBurst(vfx, V3(cb.pos.x, 0.25, cb.pos.z), (cdt % 0.35), camPos, 0xffd258, 0.85, 0.28);
      }
    }

    gary.root.visible = true;
    gary._curFace = 'hero_battle';
    const crownWorld = V3(0.0, 11.9, -1.6);

    if (te < 147.0) {
      // Cut 14A (145..147s): Foot plant directly onto flat of steel cleaver + spring launch!
      const u = clamp((te - 145.0) / 2.0);
      const gx = lerp(2.6, 3.3, smooth(u));
      const gy = lerp(3.4, 7.6, easeOutCubic(u)) + Math.sin(u * Math.PI) * 1.4;
      const gz = lerp(2.2, -0.6, smooth(u));
      gary.resetPose();
      gary.root.position.set(gx, gy, gz);
      gary.root.rotation.set(0, Math.PI + 0.35, 0);
      gary.bones.upperTorso.rotation.set(0.32, 0, 0);
      gary.bones.upperLegL.rotation.set(-0.95, 0, 0);
      gary.bones.lowerLegL.rotation.set(1.45, 0, 0);
      gary.bones.upperLegR.rotation.set(0.35, 0, 0);
      gary.bones.lowerLegR.rotation.set(0.55, 0, 0);
      if (te < 145.35) triggerImpactBurst(vfx, V3(2.6, 3.5, 2.2), te - 145.0, camPos, 0x52f2ff, 1.15, 0.32);
      camPos.set(8.6, lerp(4.2, 8.2, smooth(u)), 4.6);
      camTarget.set(gx * 0.7, gy + 1.0, gz);
      fov = 52;
    } else if (te < 148.7) {
      // Cut 14B (147.0..148.7s): Tight sprint strides right up forearm & spiked pauldron (ZERO chest clipping!)
      const u = clamp((te - 147.0) / 1.7);
      const gx = lerp(3.4, 2.6, smooth(u));
      const gy = lerp(7.8, 10.6, smooth(u));
      const gz = lerp(-0.5, -1.5, smooth(u));
      poseR15Stride(gary, gx, gz, Math.PI + 0.55, t * 14.5, { floorY: gy, crouch: 0.26, leanFwd: 0.38, strideLen: 0.65 });
      showSlashArc(vfx.smearRibbons[0], V3(gx, gy + 0.8, gz), [0.2, 0.6, 0.5], 0.75, (te - 147.0) % 0.45, 0.40, 0x38ecff);
      camPos.set(7.2, 11.4, 3.6);
      camTarget.set(1.8, 10.6, -1.8);
      fov = 48;
    } else if (te < kickHitT + 1.55) {
      // Cuts 14C & 14D: Clean outside-in launch -> FIRST-PASS HEEL-TO-CROWN PLUM-BLOSSOM KICK -> CROWN BOUNCE!
      // Starts cleanly outside GK's right shoulder (4.4, 8.8, 1.4) so ZERO pre-impact floating/clipping inside crown!
      const windU = easeInCubic(invLerp(148.7, kickHitT, te));
      const kdt = te - kickHitT;
      const spin = lerp(0.0, Math.PI * 1.15, windU) + (kdt > 0 ? easeOutCubic(clamp(kdt / 0.7)) * Math.PI * 1.15 : 0);
      const gx = kdt < 0 ? lerp(4.4, 1.45, windU) : lerp(1.45, 4.2, easeOutCubic(clamp(kdt / 1.3)));
      const gy = kdt < 0 ? lerp(8.6, 11.4, windU) : 11.4 + Math.sin(clamp(kdt / 1.3) * Math.PI) * 1.2 - clamp(kdt / 1.3) * 2.8;
      const gz = kdt < 0 ? lerp(1.6, -0.35, windU) : lerp(-0.35, 2.4, easeOutCubic(clamp(kdt / 1.3)));

      gary.resetPose();
      gary.root.position.set(gx, gy, gz);
      gary.root.rotation.set(0.22, Math.PI + spin, -0.32);
      // Extended whipping roundhouse/tornado kick leg striking DEAD ON crown height!
      gary.bones.upperLegR.rotation.set(-1.55, 0, 0.45);
      gary.bones.lowerLegR.rotation.set(0.12, 0, 0);
      gary.bones.upperLegL.rotation.set(-0.65, 0, -0.25);
      gary.bones.lowerLegL.rotation.set(1.35, 0, 0);
      gary.bones.upperArmL.rotation.set(-0.95, 0, -0.65);
      gary.bones.upperArmR.rotation.set(-0.65, 0, 0.75);

      // RICH CRIMSON-ROSE & BLAZING GOLD PLUM-BLOSSOM CRESCENT SLASH + 40 CURVED PETALS!
      if (t >= kickHitT && t < kickHitT + 1.45) {
        const pdt = t - kickHitT;
        showSlashArc(vfx.plumArcOuter, crownWorld.clone().add(V3(0.4, 0.2, 0.2)), [0.22, -0.5, 0.18], 1.40, pdt, 0.45, 0xe81e5a);
        showSlashArc(vfx.plumArcInner, crownWorld.clone().add(V3(0.4, 0.2, 0.2)), [0.22, -0.5, 0.18], 1.25, pdt, 0.38, 0xffc832);
        triggerImpactBurst(vfx, crownWorld, pdt, camPos, 0xff668e, 1.9, 0.45);
        vfx.heroPetalMat.opacity = 0.94 * (1 - clamp(pdt / 1.45));
        for (let i = 0; i < vfx.heroPetals.length; i++) {
          const p = vfx.heroPetals[i];
          p.visible = true;
          const u = p.userData;
          p.position.set(
            crownWorld.x + Math.cos(u.ang + pdt * 1.6) * u.spd * pdt * 1.45,
            crownWorld.y + u.vy * pdt - 3.6 * pdt * pdt,
            crownWorld.z + Math.sin(u.ang + pdt * 1.6) * u.spd * pdt * 1.45,
          );
          p.rotation.set(pdt * u.spin + i, pdt * u.spin * 0.7, pdt * 3.2);
          p.scale.setScalar(u.scale * 1.35);
        }
      }
      const shk = (t >= kickHitT && t < kickHitT + 0.35) ? Math.sin(t * 82) * 0.20 : 0;
      // Smoothly widens & tilts down-left after impact so we WATCH the loose crown slam & bounce on the stone!
      const followU = smooth(invLerp(kickHitT + 0.35, kickHitT + 1.25, t));
      camPos.set(lerp(-7.6, -8.8, followU) + shk, lerp(13.2, 6.4, followU) + shk * 0.3, lerp(7.8, 12.2, followU));
      camTarget.set(
        lerp(0.6, crownBouncePos.x * 0.65, followU),
        lerp(11.3, Math.max(1.4, crownBouncePos.y + 1.8), followU),
        lerp(-1.4, crownBouncePos.z * 0.75, followU),
      );
      fov = 54;
    } else {
      // Cut 14E (kickHitT+1.5..154.0s): Tucked aerial backflip -> grounded 3-point superhero landing crouch!
      const dt = te - (kickHitT + 1.5);
      const landDur = Math.max(0.8, 154.0 - (kickHitT + 1.5));
      const u = clamp(dt / landDur);
      if (u < 0.62) {
        const fu = u / 0.62;
        gary.resetPose();
        gary.root.position.set(lerp(3.6, 0.4, fu), lerp(8.8, 0.0, easeInCubic(fu)) + Math.sin(fu * Math.PI) * 1.8, lerp(2.2, 4.4, fu));
        gary.root.rotation.set(-fu * Math.PI * 2, Math.PI, 0); // Crisp tucked backflip!
        gary.bones.upperLegL.rotation.set(-1.3, 0, 0);
        gary.bones.lowerLegL.rotation.set(1.8, 0, 0);
        gary.bones.upperLegR.rotation.set(-1.3, 0, 0);
        gary.bones.lowerLegR.rotation.set(1.8, 0, 0);
      } else {
        const lu = (u - 0.62) / 0.38;
        poseR15Stance(gary, 0.4, 4.4, Math.PI, { crouch: lerp(0.82, 0.34, smooth(lu)), torsoPitch: lerp(0.55, 0.22, smooth(lu)) });
        gary.bones.upperArmR.rotation.set(-0.95 * (1 - lu), 0, 0.25); // Right fist touches stone on landing!
        showSmokeRing(vfx, V3(0.4, 0.15, 4.4), (u - 0.62) * landDur, 1.0, 2.8, 0.85, 0x424a58, 6);
      }
      camPos.set(-4.6, lerp(6.8, 3.0, smooth(u)), lerp(9.4, 10.6, smooth(u)));
      camTarget.set(0.4, lerp(5.4, 2.4, smooth(u)), 3.8);
      fov = 52;
    }
  }

  // ==========================================================================
  // SCENE 15 (154.0 – 166.0s): BOSS LUNGE -> TRUE LOW SLIDE -> 3-HIT QI BLITZ -> EXIT-WOUND QI PALM FINALE!
  // ==========================================================================
  else if (t < 166.0) {
    sets[2].visible = true;
    scene.background.setHex(0x12080e);
    lights.warm.intensity = t >= 158.0 ? 6.5 : 3.4;
    setRefs.plumPetals.visible = t >= 158.0;
    for (const fm of setRefs.magmaFissures) { fm.visible = true; fm.scale.set(1, 1, 1); }

    const hs = applyHitstop(t, 158.00, 0.083); // 5f hitstop on exact 158.00s Qi palm pierce!
    const te = hs.tEff;
    if (t >= 158.00 && t < 158.06) impactFlash = 2;

    gary.root.visible = true;
    gary._curFace = 'hero_battle';
    gk.reset(te);
    gk.crownPivot.visible = false; // Crownless enraged giant!

    if (t < 157.40) {
      // Shot 15A (154.0..157.4s):
      //   154.0..155.85: TRUE LOW MARTIAL-ARTS SLIDE (`pelvisY = 0.72m`) cleanly underneath horizontal cleaver!
      //   155.85..157.4: UNOBSTRUCTED OPEN-FLANK 3-HIT QI BLITZ (ZERO green torso or Gary back camera block!)
      const lungeU = smooth(invLerp(154.0, 155.2, t));
      const chopU = easeInQuart(invLerp(154.4, 155.45, t));
      gk.root.position.set(-0.6, 0, lerp(-3.6, -1.6, lungeU));
      gk.applyStride(lungeU * Math.PI, 0.90);
      gk.torso.rotation.y = lerp(-0.68, 0.78, chopU);
      gk.armR.rotation.set(-1.35, lerp(-0.65, 0.85, chopU), 0.78);
      gk.elbowR.rotation.set(-0.18, 0, 0);
      gk.jaw.rotation.x = 0.68;

      if (t < 156.05) {
        // TRUE LOW BASEBALL SLIDE RIGHT UNDERNEATH THE OVERHEAD HORIZONTAL CLEAVER (`154.7..156.05s`)!
        // Lane offset x = +1.95 keeps Gary >= 1.5m clear of GK's knee spikes (ZERO clipping!)
        const slideU = smooth(invLerp(154.70, 156.00, t));
        const slideEnv = Math.sin(clamp(slideU) * Math.PI) ** 0.45;
        const gz = lerp(6.2, 1.4, slideU);
        poseR15LowSlide(gary, 1.95, gz, Math.PI + 0.16, Math.max(0.25, slideEnv));
        // Translucent fiery-crimson cleaver arc cleanly above Gary's head at y=4.6m (NOT white slab!)
        showSlashArc(vfx.bossArc, V3(-0.2, 4.6, 1.6), [0.06, lerp(-0.8, 0.85, chopU), 0.06], 0.92, t - 154.65, 0.82, 0xff461c);
        if (t >= 154.85) showSmokeRing(vfx, V3(1.95, 0.14, gz + 0.6), t - 154.85, 0.9, 1.3, 0.28, 0x766c68, 4);

        // Wide unobstructed side-profile camera keeping FULL reclined low-sliding Gary + overhead cleaver dead-center!
        camPos.set(lerp(11.4, 10.6, slideU), lerp(3.0, 2.5, slideU), lerp(6.8, 4.4, slideU));
        camTarget.set(lerp(1.4, 1.5, slideU), lerp(2.5, 2.1, slideU), lerp(3.4, 1.8, slideU));
        fov = 56;
      } else {
        // Unobstructed Open-Right-Flank 3-Hit Explosive Qi Blitz (ZERO character occlusion between lens & target!)
        const hits = [
          { t: 156.25, gx: 1.9, gy: 0.0, gz: 1.4, tgt: V3(0.4, 2.8, -0.4), cam: V3(9.4, 3.4, 5.2) },
          { t: 156.70, gx: 2.1, gy: 1.1, gz: 1.2, tgt: V3(0.4, 5.2, -0.4), cam: V3(9.6, 5.0, 5.0) },
          { t: 157.12, gx: 1.6, gy: 2.3, gz: 1.3, tgt: V3(0.1, 7.2, -0.3), cam: V3(9.8, 6.4, 5.4) },
        ];
        const hi = t < 156.48 ? 0 : (t < 156.92 ? 1 : 2);
        const h = hits[hi];
        const hhs = applyHitstop(t, h.t, 0.05);
        const hdt = t - h.t;

        if (h.gy < 0.2) {
          poseR15Stance(gary, h.gx, h.gz, Math.PI + 0.35, { crouch: 0.36, torsoYaw: -0.55 });
        } else {
          gary.resetPose();
          gary.root.position.set(h.gx + hhs.vib * 0.04, h.gy, h.gz);
          gary.root.rotation.set(0, Math.PI + 0.35, 0);
          gary.bones.upperTorso.rotation.set(0.28, -0.55, 0);
          gary.bones.upperLegL.rotation.set(-0.95, 0, 0);
          gary.bones.lowerLegL.rotation.set(1.45, 0, 0);
          gary.bones.upperLegR.rotation.set(0.25, 0, 0);
          gary.bones.lowerLegR.rotation.set(0.65, 0, 0);
        }
        solveR15ArmIK(gary, 'R', h.tgt);

        if (hdt >= 0 && hdt < 0.36) {
          const fl = Math.sin(clamp(hdt / 0.28) * Math.PI);
          gk.torso.rotation.x -= 0.22 * fl;
          gk.torso.rotation.y += (hi === 0 ? -0.24 : 0.24) * fl;
          gk.head.rotation.x -= 0.26 * fl;
          triggerImpactBurst(vfx, h.tgt, hdt, camPos, hi === 2 ? 0xffe066 : 0x4ef2ff, 1.65, 0.30);
          showSlashArc(vfx.smearRibbons[hi], h.tgt.clone().add(V3(0.4, 0, 0.4)), [0.3, 0.4, hi * 0.7], 1.15, hdt, 0.24, hi === 2 ? 0xffd252 : 0x38ecff);
          for (let b = 0; b < 3; b++) {
            const bolt = vfx.qiBolts[b];
            bolt.mesh.visible = true;
            bolt.mesh.position.copy(h.tgt);
            bolt.mesh.rotation.set(t * 9 + b * 2.1, b * 1.7, t * 7);
            bolt.mat.opacity = 0.95 * (1 - hdt / 0.30);
          }
        }
        camPos.copy(h.cam).add(V3(hhs.vib * 0.16, 0, 0));
        camTarget.copy(h.tgt);
        fov = 52;
      }
    } else if (t < 158.00) {
      // Shot 15B (157.40..158.00s): FRONT-SIDE 3/4 GOLDEN QI CHARGE COIL (NEVER behind Gary's black back!)
      const u = (t - 157.40) / 0.60;
      gk.root.position.set(-0.6, 0, -1.6);
      gk.torso.rotation.x = -0.14;
      poseR15Stance(gary, 1.4, 2.6, Math.PI + 0.32, { crouch: 0.48 + u * 0.14, torsoPitch: 0.30, torsoYaw: -0.58 });
      gary.bones.upperArmR.rotation.set(-0.92, -0.35, 0.32);
      gary.bones.lowerArmR.rotation.set(-1.05, 0, 0);
      gary.root.updateMatrixWorld(true);
      gary.bones.weaponMountR.getWorldPosition(_vA);

      showPalmQi(vfx, _vA, t * 1.8, 0.85 + u * 0.65, 1.0);
      vfx.shockRing.mesh.visible = true;
      vfx.shockRing.mesh.position.copy(_vA);
      vfx.shockRing.mesh.lookAt(camPos);
      vfx.shockRing.mesh.scale.setScalar(lerp(2.4, 0.55, easeInCubic(u)));
      vfx.shockRing.mat.color.setHex(0xffd252);
      vfx.shockRing.mat.opacity = 0.85 * u;

      lights.warm.color.setHex(0xffc838);
      lights.warm.intensity = 5.5 + u * 3.0;
      lights.warm.position.copy(_vA);

      // FRONT-LEFT 3/4 CAMERA (-X, >= 5.8m clear of GK!) facing Gary's glowing eyes & blazing golden Qi charge palm!
      camPos.set(lerp(-4.8, -4.4, u), 3.15, lerp(0.8, 1.0, u));
      camTarget.set(1.0, 2.85, 2.35);
      fov = 48;
    } else if (t < 161.2) {
      // Shot 15C (158.00..161.2s): SHOWSTOPPING EXIT-WOUND GOLDEN QI LANCE -> UNOBSTRUCTED KNEE-DROP -> GOLDEN SUNRISE!
      const dt = te - 158.00;
      const corePos = V3(-0.4, 7.6, 0.05);

      if (dt < 0.72) {
        const strikeEnd = smooth(clamp(dt / 0.42));
        gary.resetPose();
        gary.root.position.set(-0.2, lerp(3.4, 3.8, strikeEnd), lerp(2.1, 1.85, strikeEnd));
        gary.root.rotation.set(0, Math.PI, 0);
        gary.bones.upperTorso.rotation.set(0.32, 0.55, 0);
        gary.bones.upperLegL.rotation.set(-0.95, 0, 0);
        gary.bones.lowerLegL.rotation.set(1.42, 0, 0);
        gary.bones.upperLegR.rotation.set(0.35, 0, 0);
        gary.bones.lowerLegR.rotation.set(0.65, 0, 0);
        solveR15ArmIK(gary, 'R', corePos.clone().add(V3(0, 0, 0.25)));
        if (dt < 0.55) showPalmQi(vfx, corePos, t * 2.0, 1.45 * (1 - dt * 0.4), 1 - dt / 0.55);
      } else {
        const lu = smooth(clamp((dt - 0.72) / 0.60));
        poseR15Stance(gary, 1.8, lerp(2.4, 4.2, lu), Math.PI + 0.28, {
          crouch: lerp(0.72, 0.16, lu),
          torsoPitch: lerp(0.42, 0.08, lu),
          floorY: Math.max(0, (1 - lu) * 2.2),
        });
      }

      // SHOWSTOPPING 18m EXIT-WOUND GOLDEN QI LANCE BLASTING CLEAN OUT THE GOBLIN KING'S BACK (`158.00..158.85s`)!
      if (dt < 0.85) {
        const bu = dt / 0.85;
        vfx.qiBeam.group.visible = true;
        vfx.qiBeam.group.position.copy(corePos);
        const sRad = Math.sin(bu * Math.PI) ** 0.42;
        vfx.qiBeam.group.scale.set(sRad * 1.15, sRad * 1.15, easeOutCubic(clamp(dt / 0.12)));
        vfx.qiBeam.mCore.opacity = 0.98 * (1 - bu * 0.65);
        vfx.qiBeam.mOuter.opacity = 0.88 * (1 - bu);

        // Crisp thin outer shockwave ring (max 4.2x — ZERO beige wall or dark oval hole!)
        vfx.shockRing.mesh.visible = true;
        vfx.shockRing.mesh.position.copy(corePos).add(V3(0, 0, -2.8));
        vfx.shockRing.mesh.rotation.set(0, 0, 0);
        vfx.shockRing.mesh.scale.setScalar(0.9 + easeOutCubic(bu) * 3.4);
        vfx.shockRing.mat.color.setHex(0xffc838);
        vfx.shockRing.mat.opacity = 0.88 * Math.sin(bu * Math.PI) ** 0.6;

        for (let b = 0; b < vfx.qiBolts.length; b++) {
          const bolt = vfx.qiBolts[b];
          bolt.mesh.visible = true;
          bolt.mesh.position.copy(corePos).add(V3(0, 0, -3.2 - (b % 3) * 2.2));
          bolt.mesh.rotation.set(t * 10 + b, b * 1.1, t * 8);
          bolt.mat.opacity = 0.95 * (1 - bu);
        }
        triggerImpactBurst(vfx, corePos.clone().add(V3(0, 0, -3.4)), dt, camPos, 0xffe478, 2.2, 0.58);
      }

      // FAST, UNMISTAKABLE BOSS COLLAPSE (CLEAVER FLUNG WIDE OUTWARD -> BOTH KNEES SLAM STONE BY 159.8s -> DAWN SUNRISE!)
      gk.chestCracks.visible = true;
      gk.chestCore.visible = dt < 0.45;
      // Dawn sunrise breaks through right as the Goblin King hits his knees (`t >= 159.35s`)!
      const dawnU = smooth(invLerp(159.35, 160.20, t));
      if (dawnU > 0.01) {
        scene.background.setHex(0x12080e).lerp(new T.Color(0x4c2830), dawnU);
        lights.hemi.color.setHex(0x3a4868).lerp(new T.Color(0xffb478), dawnU);
        lights.hemi.intensity = lerp(0.72, 1.18, dawnU);
        lights.key.color.setHex(0xffdfc2).lerp(new T.Color(0xffbe72), dawnU);
        lights.key.intensity = lerp(1.65, 2.65, dawnU);
        lights.key.position.set(lerp(14, 2, dawnU), lerp(24, 16, dawnU), lerp(16, 28, dawnU));
        lights.rim.color.setHex(0x62b4ff).lerp(new T.Color(0xffd696), dawnU);
        lights.rim.intensity = lerp(1.45, 2.35, dawnU);
        for (const fm of setRefs.magmaFissures) fm.visible = dawnU < 0.65;
      }

      if (dt < 0.95) {
        // Blown back reeling & flinging right arm wide outward so cleaver NEVER blocks his cracked chest core!
        const su = smooth(dt / 0.95);
        gk.root.position.set(-0.4, 0, lerp(-1.6, -4.4, su));
        gk.applyStride(su * Math.PI, 0.85);
        gk.torso.rotation.set(-0.36 * (1 - su * 0.35), 0.16 * Math.sin(dt * 8), 0);
        gk.head.rotation.x = -0.38;
        gk.jaw.rotation.x = 0.85;
        gk.armR.rotation.set(-0.25, 0.45, 1.15 * su); // Flung wide right away from chest!
        gk.armL.rotation.set(-0.45, -0.35, -0.95 * su);
      } else if (dt < 1.85) {
        // BOTH ARTICULATED KNEES VISIBLY BUCKLE & SLAM HARD ONTO COBBLESTONES (`158.95..159.85s`)!
        const ku = easeInCubic((dt - 0.95) / 0.90);
        gk.root.position.set(-0.4, lerp(0.0, -2.05, ku), -4.4);
        gk.legL.rotation.x = lerp(-0.1, -1.32, ku);
        gk.kneeL.rotation.x = lerp(0.2, 2.25, ku);
        gk.legR.rotation.x = lerp(0.1, -1.32, ku);
        gk.kneeR.rotation.x = lerp(0.2, 2.25, ku);
        gk.torso.rotation.x = lerp(-0.20, 0.48, ku);
        gk.head.rotation.x = lerp(-0.28, 0.36, ku);
        gk.armR.rotation.set(-0.15, 0.35, 1.05);
        gk.armL.rotation.set(-0.15, -0.35, -0.95);
        // Cleaver drops cleanly onto obsidian floor away from chest!
        const clDrop = ballisticBounce(V3(3.6, 3.2, -3.2), V3(2.4, 1.2, 0.8), dt - 0.95, 0.34, 24.0, 0.30);
        placeWorld(props.goblin_cleaver, scene, clDrop.pos, [Math.PI * 0.5, 0.0, 0.65], true);
        if (dt >= 1.72) showSmokeRing(vfx, V3(-0.4, 0.4, -4.4), dt - 1.72, 1.6, 5.2, 1.4, 0x3a2c2a, 6);
      } else {
        // Heavy forward collapse onto cobblestones under golden sunrise!
        const fu = easeInCubic(clamp((dt - 1.85) / 0.90));
        gk.root.position.set(lerp(-0.4, -0.6, fu), lerp(-2.05, 1.45, fu), lerp(-4.4, -5.8, fu));
        gk.root.rotation.set(lerp(0, Math.PI * 0.48, fu), 0.22 * fu, lerp(0, -0.35, fu));
        gk.legL.rotation.x = -0.25;
        gk.kneeL.rotation.x = 0.45;
        placeWorld(props.goblin_cleaver, scene, V3(5.2, 0.34, -2.6), [Math.PI * 0.5, 0.0, 0.65], true);
        if (dt >= 2.45) showSmokeRing(vfx, V3(-0.6, 0.8, -5.8), dt - 2.45, 2.5, 6.0, 1.8, 0x382826, 6);
      }

      const shk = (dt < 0.40 || (dt >= 1.75 && dt < 2.05)) ? Math.sin(t * 82) * 0.22 : 0;
      // DRAMATIC 3/4 SIDE-REAR HERO CAMERA (`z = -1.6 -> +8.2`):
      // First shows the FULL 18m exit-wound golden Qi lance blasting cleanly out the Goblin King's back,
      // then sweeps smoothly around to frame his unobstructed cracked chest & heavy knee-drop under golden sunrise!
      const swU = smooth(invLerp(0.75, 1.95, dt));
      camPos.set(lerp(14.2, 10.6, swU) + shk, lerp(8.0, 5.2, swU), lerp(-1.8, 7.6, swU));
      camTarget.set(lerp(-0.4, -0.2, swU), lerp(7.0, 4.2, swU), lerp(-5.2, -3.4, swU));
      fov = 56;
    } else {
      // Shots 15D & 15E (161.2..166.0s): Faceted Golden Core erupts & bounces smoothly to rest against Gary's boot!
      const dt = t - 161.2;
      // Fallen boss steaming in background
      gk.root.position.set(-0.6, 1.45, -5.8);
      gk.root.rotation.set(Math.PI * 0.48, 0.22, -0.35);
      gk.chestCore.visible = false;
      gk.chestCracks.visible = true;
      placeWorld(props.goblin_cleaver, scene, V3(3.4, 0.34, -3.2), [Math.PI * 0.5, 0.0, 0.65], true);
      showSmokeRing(vfx, V3(-0.6, 0.8, -5.8), dt + 0.45, 4.8, 7.2, 2.2, 0x2a2022, 10);

      // Gary stands calmly watching the core roll right up to his right boot toe!
      poseR15Stance(gary, 0.0, 4.2, Math.PI, { crouch: 0.08 + breath(0), headPitch: 0.28 });

      // Real ballistic core ejection from `(-0.4, 2.2, -4.6)` bouncing smoothly to `(0.52, 0.0, 3.65)` right beside Gary's boot!
      const cb = ballisticBounce(V3(-0.4, 2.2, -4.2), V3(0.42, 4.8, 4.1), dt, 0.0, 18.0, 0.48, 0.52);
      const rollSpin = cb.grounded ? Math.max(0, 1 - dt / 4.4) * 2.5 : 8.5;
      placeWorld(props.monster_core, scene, cb.pos, [dt * rollSpin, dt * 2.2, 0], true);
      lights.warm.color.setHex(0xffce42);
      lights.warm.intensity = 3.2;
      lights.warm.position.copy(cb.pos).add(V3(0, 0.6, 0));

      if (t < 163.4) {
        camPos.set(4.8, 3.2, 8.2);
        camTarget.copy(cb.pos).add(V3(0, 0.8, 0));
        fov = 48;
      } else {
        // Low crisp hero close-up of the faceted glowing crystal rolling against Gary's boot!
        const cu = smooth((t - 163.4) / 2.6);
        camPos.set(lerp(2.4, 1.9, cu), 1.35, lerp(6.8, 6.2, cu));
        camTarget.set(0.35, 0.85, 3.9);
        fov = 42;
      }
    }
  }

  // ==========================================================================
  // SCENE 16 (166.0 – 177.0s): TRUE GOLDEN SUNRISE + DENTED PAULDRON + LOOKING-DOWN SMIRK!
  // ==========================================================================
  else {
    sets[2].visible = true;
    setRefs.plumPetals.visible = true;
    // TRUE WARM AMBER-VIOLET SUNRISE SKY & VOLUMETRIC GOD RAYS (NEVER pitch-black night!)
    scene.background.setHex(0x4c2830);
    lights.hemi.color.setHex(0xffb478);
    lights.hemi.intensity = 1.15;
    lights.key.color.setHex(0xffbe72);
    lights.key.intensity = 2.65;
    lights.key.position.set(2, 16, 28); // Golden sunrise pouring right through the shattered gate arch!
    lights.rim.color.setHex(0xffd696);
    lights.rim.intensity = 2.2;
    lights.rim.position.set(0, 12, 24);
    lights.warm.color.setHex(0xffa852);
    lights.warm.intensity = 2.4;
    lights.warm.position.set(0, 4.5, 14);

    // Gentle golden-lit Mount Hua petals drifting across the dawn air!
    vfx.heroPetalMat.opacity = 0.82;
    for (let i = 0; i < 24; i++) {
      const p = vfx.heroPetals[i];
      p.visible = true;
      const ph = ((t - 166.0) * 0.16 + i * 0.19) % 1.0;
      p.position.set(
        -5.5 + (i % 8) * 1.6 + Math.sin(t * 1.4 + i) * 0.8,
        lerp(9.5, 0.4, ph),
        4.0 + Math.cos(i * 1.7) * 5.0,
      );
      p.rotation.set(t * 1.8 + i, t * 1.4, t * 1.1);
      p.scale.setScalar(0.85);
    }

    // Dissolving defeated boss far in background mist
    gk.reset(t);
    gk.root.position.set(-1.2, 1.35, -8.5);
    gk.root.rotation.set(Math.PI * 0.48, 0.25, -0.35);
    gk.chestCore.visible = false;
    gk.chestCracks.visible = true;
    showSmokeRing(vfx, V3(-1.2, 0.8, -8.5), (t - 166.0) % 4.0, 4.0, 6.0, 2.0, 0x3c2c2e, 8);

    // Grounded heavy pack (`y=0.00`, ZERO 1.0m floating!) & glowing crystal core!
    placeWorld(props.heavy_pack, scene, V3(-1.45, 0.0, 7.6), [0, 0.45, 0], true);
    placeWorld(props.monster_core, scene, V3(0.65, 0.0, 6.8), [0, t * 0.8, 0], true);

    gary.root.visible = briggs.root.visible = true;
    gary._curFace = 'hero_payback';
    briggs._curFace = 'briggs_stunned';

    // Briggs trembling/panting on one knee beside his visibly CRUSHED/CHARRED gold pauldron!
    const pant = Math.sin(t * 4.5) * 0.035;
    poseR15Kneel(briggs, -0.8, 8.6, 0.22, 0.12, {
      torsoPitch: 0.22 + pant,
      headPitch: -0.34, // Looking UP at Gary in stunned awe!
      headYaw: -0.18,
    });
    briggs.bones.upperArmL.rotation.set(-0.95, 0.45, -0.25);
    briggs.bones.lowerArmL.rotation.set(-0.95, 0, 0);
    mountTo(props.broken_sword_hilt, briggs.bones.weaponMountR, [0, 0, 0], [0.22, 0, 0]);

    // Gary stands tall, relaxed shoulders, GENUINELY TILTING HIS CHIN DOWN AT BRIGGS (`headPitch = +0.26`!)
    const talk = (t >= 173.4 && t <= 176.5) ? 1.0 : 0.0;
    poseR15Stance(gary, 0.2, 6.4, 0.32, {
      crouch: 0.06 + breath(0),
      torsoPitch: 0.06,
      torsoYaw: -0.14,
      headPitch: 0.26 + (talk ? 0.045 * Math.sin(t * 11.0) : 0.015 * Math.sin(t * 2.0)), // ACTUALLY LOOKING DOWN!
      headYaw: -0.10,
    });
    gary.bones.head.rotation.z = 0.05 * Math.sin(t * 1.8);
    // Natural relaxed arms (NO stiff arm sticking straight sideways into Briggs!)
    gary.bones.upperArmL.rotation.set(-0.18, 0, -0.14);
    gary.bones.lowerArmL.rotation.set(-0.32, 0, 0);
    gary.bones.upperArmR.rotation.set(-0.24 + talk * 0.08 * Math.sin(t * 6), 0, 0.16);
    gary.bones.lowerArmR.rotation.set(-0.42, 0, 0);

    if (t < 169.0) {
      // Shot 16A (166..169s): Golden sunrise wide shot framing shattered gate + volumetric dawn rays + Gary & Briggs!
      const u = smooth((t - 166.0) / 3.0);
      camPos.set(lerp(4.6, 3.8, u), lerp(3.4, 3.8, u), lerp(2.2, 1.4, u));
      camTarget.set(-0.2, 4.0, 14.5); // Looks right past Gary & Briggs toward the sun-drenched shattered gate!
      fov = 54;
    } else if (t < 172.0) {
      // Shot 16B (169..172s): Crisp close-up of stunned Briggs + visibly crushed/charred gold pauldron!
      const u = smooth((t - 169.0) / 3.0);
      camPos.set(lerp(-3.6, -3.1, u), 2.85, lerp(11.6, 11.0, u));
      camTarget.set(-0.85, 2.55, 8.6);
      fov = 44;
    } else {
      // Shot 16C (172..177s): ICONIC LOW-ANGLE LOOKING UP AT GARY BACKLIT BY SUNRISE (100% CLEAR OF BRIGGS!)
      const u = smooth((t - 172.0) / 5.0);
      camPos.set(lerp(2.8, 2.4, u), 2.75, lerp(10.8, 10.2, u));
      camTarget.set(0.2, 4.25, 6.4); // Looking UP at Gary's sunlit face tilted DOWN toward Briggs!
      fov = 42;
    }
  }

  // Enforce universal camera-vs-pillar clearance in Set 2 so NO pillar can EVER block the viewport!
  if (sets[2].visible) {
    keepCameraClearOfPillars(camPos, camTarget, setRefs.pillars);
  }
  camera.position.copy(camPos);
  camera.fov = fov;
  camera.lookAt(camTarget);
  camera.updateProjectionMatrix();

  return { impactFlash, blackFade, fov, camTarget };
}
