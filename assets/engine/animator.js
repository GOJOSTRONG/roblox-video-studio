// ============================================================================
// Deterministic 60 FPS Martial Combat Animator & Drop Physics Engine
// ============================================================================
// Pure stateless functional evaluators f(t) -> pose / kinematics.
// Zero mutable state between frames => bit-identical across all 20 CI VMs!
//
// Core capabilities:
//   1. 5-phase martial strike curves:
//        anticipation -> 2-frame strike -> 3-4 frame hit-stop -> overshoot -> settle
//   2. Analytic drop/fall kinematics:
//        gravity -> fast fall -> exact ground impact -> small bounce -> deep knee-bend -> recover
//   3. Planted-foot stride & combat footwork planner (drives R15 2-bone IK)
//   4. Living micro-acting (breathing, head micro-tracking, natural blink)
// ============================================================================

export const DEFAULT_FPS = 60;

export const clamp = (v, lo, hi) => (v < lo ? lo : (v > hi ? hi : v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const u = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return u * u * (3 - 2 * u);
};

export const easeInQuad = (t) => { const u = clamp(t, 0, 1); return u * u; };
export const easeOutQuad = (t) => { const u = clamp(t, 0, 1); return 1 - (1 - u) * (1 - u); };
export const easeInCubic = (t) => { const u = clamp(t, 0, 1); return u * u * u; };
export const easeOutCubic = (t) => { const u = clamp(t, 0, 1); return 1 - Math.pow(1 - u, 3); };
export const easeInOutCubic = (t) => {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};
export const easeOutQuart = (t) => { const u = clamp(t, 0, 1); return 1 - Math.pow(1 - u, 4); };
export const easeOutBack = (t, s = 1.55) => {
  const u = clamp(t, 0, 1);
  return 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2);
};
export const dampedSpring = (t, freq = 14.0, decay = 7.5) => {
  const u = clamp(t, 0, 1);
  return 1 - Math.exp(-decay * u) * Math.cos(freq * u);
};

// All standard R15 FK vector channels
const POSE_KEYS = [
  'pelvisOffset', 'pelvisRot', 'waistRot', 'neckRot', 'headRot',
  'upperArmL', 'lowerArmL', 'handL',
  'upperArmR', 'lowerArmR', 'handR',
  'upperLegL', 'lowerLegL', 'footL',
  'upperLegR', 'lowerLegR', 'footR',
];

function lerpVec3(a, b, u) {
  const ax = a ? (a[0] || 0) : 0, ay = a ? (a[1] || 0) : 0, az = a ? (a[2] || 0) : 0;
  const bx = b ? (b[0] || 0) : 0, by = b ? (b[1] || 0) : 0, bz = b ? (b[2] || 0) : 0;
  return [ax + (bx - ax) * u, ay + (by - ay) * u, az + (bz - az) * u];
}

/**
 * Blend two R15 pose dictionaries smoothly (pure, allocates fresh output).
 */
export function lerpPose(poseA, poseB, u) {
  const out = {};
  for (const k of POSE_KEYS) {
    const a = poseA && poseA[k];
    const b = poseB && poseB[k];
    if (a || b) {
      out[k] = lerpVec3(a, b, u);
    }
  }
  return out;
}

/**
 * Add an additive delta pose scaled by weight w onto a base pose.
 */
export function addPose(basePose, deltaPose, w = 1.0) {
  const out = {};
  for (const k of POSE_KEYS) {
    const a = basePose && basePose[k];
    const d = deltaPose && deltaPose[k];
    if (a || d) {
      out[k] = [
        (a ? a[0] : 0) + (d ? d[0] * w : 0),
        (a ? a[1] : 0) + (d ? d[1] * w : 0),
        (a ? a[2] : 0) + (d ? d[2] * w : 0),
      ];
    }
  }
  return out;
}

// ============================================================================
// 1. 5-PHASE MARTIAL STRIKE EVALUATOR (60 FPS)
//    anticipation -> 2-frame strike -> 3-4 frame hit-stop -> overshoot -> settle
// ============================================================================

/**
 * Compute exact phase boundaries for a strike locked strictly to its contact
 * timestamp `tContact` (e.g., exact frame `fContact / 60`).
 */
export function getStrikeTimeline(spec) {
  const fps = spec.fps || DEFAULT_FPS;
  const strikeFrames = spec.strikeFrames !== undefined ? spec.strikeFrames : 2;
  const hitStopFrames = spec.hitStopFrames !== undefined ? spec.hitStopFrames : 4;
  const antDur = spec.antDur !== undefined ? spec.antDur : 0.24;
  const overDur = spec.overDur !== undefined ? spec.overDur : 0.16;
  const settleDur = spec.settleDur !== undefined ? spec.settleDur : 0.26;
  const tContact = spec.tContact;

  const strikeDur = strikeFrames / fps;
  const hitStopDur = hitStopFrames / fps;

  const tStrikeStart = tContact - strikeDur;
  const tAntStart = tStrikeStart - antDur;
  const tHitStopEnd = tContact + hitStopDur;
  const tOverEnd = tHitStopEnd + overDur;
  const tEnd = tOverEnd + settleDur;

  return {
    fps,
    strikeFrames,
    hitStopFrames,
    tAntStart,
    tStrikeStart,
    tContact,
    tHitStopEnd,
    tOverEnd,
    tEnd,
    antDur,
    strikeDur,
    hitStopDur,
    overDur,
    settleDur,
  };
}

/**
 * Evaluate a 5-phase martial strike at timestamp `t` (pure function of `t`).
 * Returns phase metadata AND composed R15 pose when `poses` is supplied:
 *   poses = { guard, ant, contact, overshoot }
 */
export function evalStrikeAction(t, spec, poses = null) {
  const tl = getStrikeTimeline(spec);
  const frameDt = 1.0 / tl.fps;

  if (t < tl.tAntStart || t > tl.tEnd) {
    return {
      active: false,
      phase: 'idle',
      u: 0,
      isStrike: false,
      isContactFrame: false,
      isHitStop: false,
      smearAlpha: 0,
      hitVib: 0,
      pose: poses ? poses.guard : null,
      timeline: tl,
    };
  }

  let phase = 'idle';
  let u = 0;
  let smearAlpha = 0;
  let hitVib = 0;
  let isStrike = false;
  let isHitStop = false;
  let isContactFrame = false;
  let pose = poses ? poses.guard : null;

  if (t < tl.tStrikeStart) {
    // Phase 1: ANTICIPATION (coil back, build potential energy)
    phase = 'anticipation';
    u = clamp((t - tl.tAntStart) / Math.max(1e-5, tl.antDur), 0, 1);
    const e = easeInOutCubic(u);
    if (poses) pose = lerpPose(poses.guard, poses.ant, e);
  } else if (t < tl.tContact) {
    // Phase 2: 2-FRAME EXPLOSIVE STRIKE (snaps from coiled wind-up to exact contact!)
    phase = 'strike';
    isStrike = true;
    u = clamp((t - tl.tStrikeStart) / Math.max(1e-5, tl.strikeDur), 0, 1);
    const e = easeOutCubic(u);
    smearAlpha = Math.sin(clamp(u, 0, 1) * Math.PI);
    if (poses) pose = lerpPose(poses.ant, poses.contact, e);
  } else if (t < tl.tHitStopEnd) {
    // Phase 3: 3-4 FRAME HIT-STOP (impact freeze-frame with visceral high-freq vibration!)
    phase = 'hitStop';
    isHitStop = true;
    u = clamp((t - tl.tContact) / Math.max(1e-5, tl.hitStopDur), 0, 1);
    isContactFrame = (t - tl.tContact) < (frameDt * 1.1);
    // Micro-vibration during impact freeze conveys steel-on-steel kinetic shock
    hitVib = Math.sin((t - tl.tContact) * 320.0) * (1.0 - u * 0.45);
    smearAlpha = (1.0 - u) * 0.45;
    if (poses) {
      pose = addPose(poses.contact, {
        waistRot: [0, hitVib * 0.024, hitVib * 0.014],
        upperArmR: [hitVib * 0.020, 0, hitVib * 0.018],
        handR: [hitVib * 0.032, 0, hitVib * 0.025],
      }, 1.0);
    }
  } else if (t < tl.tOverEnd) {
    // Phase 4: OVERSHOOT (explosive follow-through past the impact point!)
    phase = 'overshoot';
    u = clamp((t - tl.tHitStopEnd) / Math.max(1e-5, tl.overDur), 0, 1);
    const e = easeOutQuart(u);
    smearAlpha = Math.max(0, (1.0 - u * 1.6)) * 0.35;
    if (poses) pose = lerpPose(poses.contact, poses.overshoot, e);
  } else {
    // Phase 5: SETTLE (damped spring return into crisp combat guard)
    phase = 'settle';
    u = clamp((t - tl.tOverEnd) / Math.max(1e-5, tl.settleDur), 0, 1);
    const e = easeOutCubic(u);
    const settleBounce = Math.sin(u * Math.PI * 2.0) * Math.exp(-u * 4.5) * 0.08;
    if (poses) {
      pose = lerpPose(poses.overshoot, poses.guard, clamp(e + settleBounce, 0, 1.06));
    }
  }

  return {
    active: true,
    phase,
    u,
    isStrike,
    isContactFrame,
    isHitStop,
    smearAlpha,
    hitVib,
    pose,
    timeline: tl,
  };
}

// ============================================================================
// 2. ANALYTIC DROP, GRAVITY, FAST FALL, IMPACT, SMALL BOUNCE & KNEE-BEND
//    Strictly closed-form kinematics: y(t) >= floorY on EVERY frame!
// ============================================================================

/**
 * Compute exact timestamps for a ballistic drop & bounce landing so visual
 * keyframes, VFX shockwaves, Gate 2 audit frames, and layered SFX all share
 * the EXACT same 1/60s timestamps.
 */
export function computeDropTimeline(spec) {
  const floorY = spec.floorY !== undefined ? spec.floorY : 0.0;
  const g = spec.g !== undefined ? spec.g : 44.0;
  const yStart = spec.yStart;
  const v0y = spec.v0y !== undefined ? spec.v0y : 0.0;
  const tLaunch = spec.tLaunch;
  const restitution = spec.bounceRestitution !== undefined ? spec.bounceRestitution : 0.24;
  const crouchDownDur = spec.crouchDownDur !== undefined ? spec.crouchDownDur : 0.11;
  const crouchHoldDur = spec.crouchHoldDur !== undefined ? spec.crouchHoldDur : 0.06;
  const recoverDur = spec.recoverDur !== undefined ? spec.recoverDur : 0.34;

  const hDrop = Math.max(0.0, yStart - floorY);
  const disc = Math.max(0.0, v0y * v0y + 2.0 * g * hDrop);
  const vyImpact = Math.sqrt(disc);
  const tFallDur = (v0y + vyImpact) / g;
  const tImpact = tLaunch + tFallDur;

  const vyBounce = vyImpact * restitution;
  const tBounceDur = (2.0 * vyBounce) / g;
  const tBouncePeak = tImpact + vyBounce / g;
  const tBounceLand = tImpact + tBounceDur;
  const bouncePeakY = floorY + (vyBounce * vyBounce) / (2.0 * g);

  const tDeepCrouch = tBounceLand + crouchDownDur;
  const tRecoverStart = tDeepCrouch + crouchHoldDur;
  const tRecoverEnd = tRecoverStart + recoverDur;

  return {
    floorY,
    g,
    tLaunch,
    tFallDur,
    tImpact,
    vyImpact,
    vyBounce,
    tBouncePeak,
    bouncePeakY,
    tBounceDur,
    tBounceLand,
    tDeepCrouch,
    tRecoverStart,
    tRecoverEnd,
  };
}

/**
 * Evaluate exact deterministic drop kinematics at time `t`.
 * Returns:
 *   { phase, x, y, z, vy, crouchAmount, airTilt, impactPulse, feetPlanted, timeline }
 * Guaranteed invariant: `y >= floorY` on 100% of frames!
 */
export function evalDropPhysics(t, spec) {
  const tl = computeDropTimeline(spec);
  const xStart = spec.xStart || 0;
  const zStart = spec.zStart || 0;
  const xLand = spec.xLand !== undefined ? spec.xLand : xStart;
  const zLand = spec.zLand !== undefined ? spec.zLand : zStart;
  const xSlide = spec.xSlide !== undefined ? spec.xSlide : xLand;
  const zSlide = spec.zSlide !== undefined ? spec.zSlide : zLand;
  const v0y = spec.v0y !== undefined ? spec.v0y : 0.0;
  const crouchDepth = spec.crouchDepth !== undefined ? spec.crouchDepth : 0.78;

  // Before launch: perched cleanly at start height
  if (t <= tl.tLaunch) {
    return {
      phase: 'preLaunch',
      x: xStart,
      y: Math.max(tl.floorY, spec.yStart),
      z: zStart,
      vy: 0,
      crouchAmount: 0,
      pelvisDip: 0,
      airTilt: 0,
      feetPlanted: true,
      timeline: tl,
    };
  }

  // Phase 1: FAST FALL under gravity (or launch arc -> fast fall)
  if (t < tl.tImpact) {
    const dt = t - tl.tLaunch;
    const frac = clamp(dt / Math.max(1e-5, tl.tFallDur), 0, 1);
    const y = Math.max(tl.floorY, spec.yStart + v0y * dt - 0.5 * tl.g * dt * dt);
    const vy = v0y - tl.g * dt;
    const x = lerp(xStart, xLand, frac);
    const z = lerp(zStart, zLand, frac);
    // Athletic aerial tuck increases as downward speed builds
    const fallSpeedNorm = clamp(-vy / Math.max(1.0, tl.vyImpact), -0.6, 1.0);
    return {
      phase: vy > 0 ? 'rise' : 'fall',
      x,
      y,
      z,
      vy,
      crouchAmount: 0,
      pelvisDip: 0,
      airTilt: fallSpeedNorm,
      feetPlanted: false,
      timeline: tl,
    };
  }

  // Phase 2: IMPACT & SMALL ATHLETIC BOUNCE
  if (t < tl.tBounceLand) {
    const dt = t - tl.tImpact;
    const u = clamp(dt / Math.max(1e-5, tl.tBounceDur), 0, 1);
    const y = Math.max(tl.floorY, tl.floorY + tl.vyBounce * dt - 0.5 * tl.g * dt * dt);
    const vy = tl.vyBounce - tl.g * dt;
    // Small horizontal momentum carry into slide-stop position
    const horizU = easeOutQuad(u * 0.7);
    const x = lerp(xLand, xSlide, horizU);
    const z = lerp(zLand, zSlide, horizU);
    // Exact ground-contact frame check (first 1.5 frames at 60fps = impact!)
    const isImpactFrame = dt < (1.5 / DEFAULT_FPS);
    return {
      phase: isImpactFrame ? 'impact' : 'bounce',
      x,
      y,
      z,
      vy,
      crouchAmount: isImpactFrame ? 0.32 : 0.14 * (1.0 - Math.sin(u * Math.PI)),
      pelvisDip: isImpactFrame ? crouchDepth * 0.34 : 0.08,
      airTilt: isImpactFrame ? 0.15 : -0.10 * Math.sin(u * Math.PI),
      feetPlanted: isImpactFrame,
      timeline: tl,
    };
  }

  // Phase 3: DEEP KNEE-BEND ABSORPTION (feet 100% locked on floorY = 0.000!)
  if (t < tl.tDeepCrouch) {
    const u = clamp((t - tl.tBounceLand) / Math.max(1e-5, tl.tDeepCrouch - tl.tBounceLand), 0, 1);
    const e = easeOutQuad(u);
    const x = lerp(xLand, xSlide, 0.7 + 0.3 * e);
    const z = lerp(zLand, zSlide, 0.7 + 0.3 * e);
    return {
      phase: 'crouch',
      x,
      y: tl.floorY,
      z,
      vy: 0,
      crouchAmount: lerp(0.28, 1.0, e),
      pelvisDip: lerp(crouchDepth * 0.28, crouchDepth, e),
      airTilt: 0,
      feetPlanted: true,
      timeline: tl,
    };
  }

  // Phase 4: HOLD COMPRESSION (felt weight at bottom of knee bend!)
  if (t < tl.tRecoverStart) {
    return {
      phase: 'crouchHold',
      x: xSlide,
      y: tl.floorY,
      z: zSlide,
      vy: 0,
      crouchAmount: 1.0,
      pelvisDip: crouchDepth,
      airTilt: 0,
      feetPlanted: true,
      timeline: tl,
    };
  }

  // Phase 5: ATHLETIC RECOVERY RISE BACK TO STANCE
  if (t < tl.tRecoverEnd) {
    const u = clamp((t - tl.tRecoverStart) / Math.max(1e-5, tl.tRecoverEnd - tl.tRecoverStart), 0, 1);
    const e = easeOutCubic(u);
    const c = 1.0 - e;
    return {
      phase: 'recover',
      x: xSlide,
      y: tl.floorY,
      z: zSlide,
      vy: 0,
      crouchAmount: c,
      pelvisDip: crouchDepth * c,
      airTilt: 0,
      feetPlanted: true,
      timeline: tl,
    };
  }

  // Settled firmly on floor
  return {
    phase: 'landed',
    x: xSlide,
    y: tl.floorY,
    z: zSlide,
    vy: 0,
    crouchAmount: 0,
    pelvisDip: 0,
    airTilt: 0,
    feetPlanted: true,
    timeline: tl,
  };
}

// ============================================================================
// 3. PLANTED-FOOT IK FOOTWORK TRACKER
//    Guarantees zero foot sliding: feet stay locked on exact world XZ when
//    planted, and lift cleanly along parabolic arcs during discrete steps!
// ============================================================================

/**
 * Evaluate a single foot's exact world position & orientation at time `t`
 * from an ordered list of stance positions & step transitions:
 *   track = [
 *     { tArrive: 0.0, pos: [x, 0, z], yaw: 0 },
 *     { tLift: 2.0, tArrive: 2.28, pos: [x2, 0, z2], yaw: 0.2, liftH: 0.55 },
 *     ...
 *   ]
 */
export function evalFootTrack(t, track, floorY = 0.0) {
  if (!track || track.length === 0) {
    return { x: 0, y: floorY, z: 0, yaw: 0, pitch: 0, planted: true };
  }
  if (t <= track[0].tArrive) {
    const k = track[0];
    return { x: k.pos[0], y: Math.max(floorY, k.pos[1]), z: k.pos[2], yaw: k.yaw || 0, pitch: 0, planted: true };
  }
  for (let i = 1; i < track.length; i++) {
    const prev = track[i - 1];
    const curr = track[i];
    const tLift = curr.tLift !== undefined ? curr.tLift : prev.tArrive;
    if (t < tLift) {
      // STRICTLY PLANTED at prev.pos (zero drift!)
      return {
        x: prev.pos[0],
        y: Math.max(floorY, prev.pos[1]),
        z: prev.pos[2],
        yaw: prev.yaw || 0,
        pitch: 0,
        planted: true,
      };
    }
    if (t < curr.tArrive) {
      // Swinging step arc between prev.pos and curr.pos
      const u = clamp((t - tLift) / Math.max(1e-5, curr.tArrive - tLift), 0, 1);
      const e = easeInOutCubic(u);
      const liftH = curr.liftH !== undefined ? curr.liftH : 0.48;
      const arcY = Math.sin(u * Math.PI) * liftH;
      const baseY = lerp(prev.pos[1], curr.pos[1], e);
      return {
        x: lerp(prev.pos[0], curr.pos[0], e),
        y: Math.max(floorY, baseY + arcY),
        z: lerp(prev.pos[2], curr.pos[2], e),
        yaw: lerp(prev.yaw || 0, curr.yaw || 0, e),
        pitch: Math.sin(u * Math.PI * 2.0) * 0.14,
        planted: false,
      };
    }
  }
  const last = track[track.length - 1];
  return {
    x: last.pos[0],
    y: Math.max(floorY, last.pos[1]),
    z: last.pos[2],
    yaw: last.yaw || 0,
    pitch: 0,
    planted: true,
  };
}

// ============================================================================
// 4. LIVING MICRO-ACTING LAYER (Stateless breathing + combat intensity)
// ============================================================================

export function evalCombatBreathing(t, phaseOffset = 0, intensity = 1.0) {
  const b = Math.sin(t * 3.8 + phaseOffset);
  return {
    pelvisOffset: [0, b * 0.024 * intensity, 0],
    waistRot: [b * 0.025 * intensity, 0, 0],
    upperArmL: [0, 0, -b * 0.032 * intensity],
    upperArmR: [0, 0, b * 0.032 * intensity],
    headRot: [-b * 0.018 * intensity, 0, 0],
  };
}

// ============================================================================
// 5. DETERMINISTIC STATELESS SPRING HAIR PHYSICS (Bit-Identical on Any VM!)
//    Evaluates multi-joint hair chain angles as a pure closed-form function f(t):
//      - Dash lag: delayed local horizontal velocity pitches & sways locks back
//      - Fall lift: downward velocity lifts locks & ponytail cleanly upward
//      - Landing & Hit bounce: damped harmonic spring impulse convolution
// ============================================================================

/**
 * Compute deterministic 3-joint spring rotations `[{ pitch, yaw, roll, spread }, ...]`
 * purely from timestamp `t`, analytic position sampler `posFn(ts) -> { x, y, z, yaw }`,
 * and discrete impact/landing impulse list:
 *   impulses = [{ t, ampY, ampFwd, ampSide, freq, decay }, ...]
 */
export function evalHairSpring(t, posFn, impulses = [], numJoints = 3) {
  const out = [];
  const h = 0.016; // symmetric velocity finite-difference step

  for (let j = 0; j < numJoints; j++) {
    // Travelling-wave chain lag: child joints trail parent joints by 30ms each!
    const delay = j * 0.032;
    const tj = Math.max(0, t - delay);
    const p0 = posFn(Math.max(0, tj - h));
    const p1 = posFn(tj);
    const p2 = posFn(tj + h);
    const span = Math.max(1e-4, (tj + h) - Math.max(0, tj - h));

    const vx = (p2.x - p0.x) / span;
    const vy = (p2.y - p0.y) / span;
    const vz = (p2.z - p0.z) / span;

    // Transform world velocity into character local frame (character faces local +Z)
    const yaw = p1.yaw || 0;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const vFwd = vx * sy + vz * cy;    // moving forward (+Z) -> hair trails straight back!
    const vRight = vx * cy - vz * sy;  // strafing right -> hair trails left!

    const jWeight = 0.65 + j * 0.30; // tips whip & lift slightly more than roots!

    // 1. Fall lift (when falling vy < 0 -> positive pitch lifts -Z hair locks upward!)
    const fallLift = vy < -0.5 ? clamp(-vy * 0.032, 0, 0.52) : clamp(-vy * 0.014, -0.22, 0.0);
    // 2. Dash lag (moving forward stretches/lifts locks back; dashing back whips forward!)
    const dashLift = clamp(vFwd * 0.042, -0.32, 0.38);
    const lateralSway = clamp(-vRight * 0.048, -0.34, 0.34);

    // 3. Analytical damped spring bounce from landings & hits (exact closed form!)
    let springPitch = 0;
    let springYaw = 0;
    let springRoll = 0;
    for (let i = 0; i < impulses.length; i++) {
      const imp = impulses[i];
      const dt = t - imp.t - j * 0.024;
      if (dt < 0 || dt > 0.85) continue;
      const decay = (imp.decay !== undefined ? imp.decay : 6.2) - j * 0.55;
      const freq = (imp.freq !== undefined ? imp.freq : 21.0) - j * 2.2;
      const env = Math.exp(-dt * Math.max(2.0, decay));
      // Negative initial sine dips hair on landing impact, then rebounds upward cleanly!
      const osc = Math.sin(dt * freq) * env;
      springPitch += ((imp.ampY || 0) + (imp.ampFwd || 0)) * osc;
      springYaw += (imp.ampSide || 0) * osc;
      springRoll += (imp.ampSide || 0) * 0.55 * osc;
    }

    // 4. Subtle ambient martial wind ripple so hair feels alive even in stances
    const breeze = Math.sin(t * 4.2 - j * 0.9) * 0.038;

    out.push({
      pitch: clamp((fallLift + dashLift + springPitch + breeze) * jWeight, -0.68, 0.78),
      yaw: clamp((lateralSway + springYaw) * jWeight, -0.55, 0.55),
      roll: clamp((lateralSway * 0.5 + springRoll) * jWeight, -0.45, 0.45),
      spread: clamp((Math.max(0, fallLift) * 0.35 + Math.abs(springPitch) * 0.25), 0, 0.30),
    });
  }
  return out;
}

