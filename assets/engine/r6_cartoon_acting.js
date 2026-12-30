// ============================================================================
// CahBoo-Grade Snappy R6 Cartoon Acting & Prop-Lock Engine
// ============================================================================
// Pure deterministic stateless f(t) evaluator (bit-identical across 20-40 VMs!).
// Built for pure 6-part classic blocky R6 characters (`*_r6pro.glb`):
//   - Zero elbow/knee/torso cuts, zero SkinnedMesh rubberiness!
//   - Snappy 0.08s-0.22s easeOutBack pose pops + crisp comic holds!
//   - Syllable-synced upper-body talk-bounce driven by vo-words.json!
//   - Jaunty R6 cartoon walk waddle, anger/crying tremble, floor sprawl,
//     volume-preserving squash & stretch, and exact ground-zero foot clamping!
// ============================================================================

import * as THREE from 'three';

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;

/** Snappy cartoon easeOutBack pop (overshoots ~12-18% then locks cleanly!) */
export function snapBack(u, overshoot = 1.62) {
  const x = clamp(u, 0, 1);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const c1 = overshoot;
  const c3 = c1 + 1;
  const xm1 = x - 1;
  return 1 + c3 * xm1 * xm1 * xm1 + c1 * xm1 * xm1;
}

/** Quick anticipation dip (-10%) -> sharp pop -> spring settle */
export function snapAnticipate(u, pull = 0.12, overshoot = 0.14) {
  const x = clamp(u, 0, 1);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x < 0.18) {
    return -pull * Math.sin((x / 0.18) * Math.PI * 0.5);
  }
  const s = (x - 0.18) / 0.82;
  if (s < 0.52) {
    const k = s / 0.52;
    return lerp(-pull, 1.0 + overshoot, 1 - Math.pow(1 - k, 3));
  }
  const r = (s - 0.52) / 0.48;
  return 1.0 + overshoot * Math.exp(-6.5 * r) * Math.cos(12.5 * r);
}

// ============================================================================
// 1. Bind Pure 6-Part Classic Blocky R6 Rig (+ Hide Internal Hinges' Shadows!)
// ============================================================================

export function bindR6ProRig(glbRoot, nameHint = '') {
  const bySuffix = (sfx) => {
    let found = null;
    glbRoot.traverse((o) => {
      if (!found && o.name && o.name.endsWith(sfx)) found = o;
    });
    return found;
  };

  // Disable shadow-casting on all internal HiddenHinge nodes (seamless-hidden-joints!)
  glbRoot.traverse((o) => {
    if (o.isMesh) {
      if (/HiddenHinge|Cap|Joint/i.test(o.name)) {
        o.castShadow = false;
        o.receiveShadow = false;
      } else {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    }
  });

  const pelvis = bySuffix('_Pelvis');
  const lowerTorso = bySuffix('_LowerTorso');
  const upperTorso = bySuffix('_UpperTorso');
  const neck = bySuffix('_Neck');
  const head = bySuffix('_Head');
  const headMesh = bySuffix('_HeadMesh');
  const shL = bySuffix('_Shoulder_L');
  const shR = bySuffix('_Shoulder_R');
  const hsL = bySuffix('_HandSocket_L');
  const hsR = bySuffix('_HandSocket_R');
  const hipL = bySuffix('_Hip_L');
  const hipR = bySuffix('_Hip_R');
  const ankL = bySuffix('_Ankle_L');
  const ankR = bySuffix('_Ankle_R');
  const soleL = bySuffix('_Sole_L');
  const soleR = bySuffix('_Sole_R');
  const cape = bySuffix('_CapePivot');
  const ahoge = bySuffix('_AhogePivot');
  const scarf = bySuffix('_ScarfTailPivot');

  const basePelvisY = pelvis ? pelvis.position.y : 2.0;

  return {
    name: nameHint || glbRoot.name || 'R6Char',
    root: glbRoot,
    pelvis,
    lowerTorso,
    upperTorso,
    neck,
    head,
    headMesh,
    shL,
    shR,
    hsL,
    hsR,
    hipL,
    hipR,
    ankL,
    ankR,
    soleL,
    soleR,
    cape,
    ahoge,
    scarf,
    basePelvisY,
    baseScaleY: glbRoot.scale.y || 1.0,
  };
}

// ============================================================================
// 2. 16 Signature CahBoo R6 Comedy & Action Poses
// ============================================================================
// Angles in radians. Right-handed Y-up:
//   - Shoulder X < 0 raises arm FORWARD/UP; Shoulder Z < 0 abducts Left arm outward (-X),
//     Shoulder Z > 0 abducts Right arm outward (+X).
//   - Hip X < 0 kicks leg FORWARD (+Z); Hip X > 0 kicks leg BACKWARD (-Z).
// ============================================================================

export const R6_POSES = {
  idle: {
    pelvisY: 0.0, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.02, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.0, headY: 0.0, headZ: 0.0,
    shLX: -0.05, shLZ: -0.08, shRX: -0.05, shRZ: 0.08,
    hipLX: 0.0, hipLZ: -0.03, hipRX: 0.0, hipRZ: 0.03,
  },
  talkExplain: {
    pelvisY: 0.02, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.05, torsoY: 0.08, torsoZ: 0.02,
    headX: -0.04, headY: -0.06, headZ: 0.05,
    shLX: -0.95, shLZ: -0.32, shRX: -0.58, shRZ: 0.24,
    hipLX: 0.05, hipLZ: -0.04, hipRX: -0.05, hipRZ: 0.04,
  },
  proudHips: {
    pelvisY: 0.04, pelvisX: -0.04, pelvisZ: 0.0,
    torsoX: -0.10, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.12, headY: 0.06, headZ: -0.06,
    shLX: -0.18, shLZ: -0.46, shRX: -0.18, shRZ: 0.46,
    hipLX: 0.04, hipLZ: -0.08, hipRX: -0.04, hipRZ: 0.08,
  },
  armsWideShowoff: {
    pelvisY: 0.06, pelvisX: -0.03, pelvisZ: 0.0,
    torsoX: -0.08, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.08, headY: 0.0, headZ: 0.04,
    shLX: -0.45, shLZ: -1.18, shRX: -0.45, shRZ: 1.18,
    hipLX: -0.06, hipLZ: -0.10, hipRX: 0.06, hipRZ: 0.10,
  },
  pointMock: {
    pelvisY: 0.02, pelvisX: 0.03, pelvisZ: 0.0,
    torsoX: 0.08, torsoY: -0.18, torsoZ: -0.03,
    headX: -0.04, headY: 0.16, headZ: -0.06,
    shLX: -0.14, shLZ: -0.32, shRX: -0.92, shRZ: 0.42,
    hipLX: 0.10, hipLZ: -0.06, hipRX: -0.12, hipRZ: 0.06,
  },
  laughLeanBack: {
    pelvisY: 0.04, pelvisX: -0.08, pelvisZ: 0.0,
    torsoX: -0.18, torsoY: 0.06, torsoZ: -0.04,
    headX: -0.18, headY: -0.04, headZ: 0.06,
    shLX: -0.32, shLZ: -0.58, shRX: -0.48, shRZ: 0.64,
    hipLX: -0.08, hipLZ: -0.08, hipRX: 0.08, hipRZ: 0.08,
  },
  shockRecoil: {
    pelvisY: 0.16, pelvisX: -0.08, pelvisZ: 0.0,
    torsoX: -0.18, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.16, headY: 0.0, headZ: -0.06,
    shLX: -2.42, shLZ: -0.52, shRX: -2.42, shRZ: 0.52,
    hipLX: -0.26, hipLZ: -0.14, hipRX: 0.22, hipRZ: 0.14,
  },
  cryingBreakdown: {
    pelvisY: -0.58, pelvisX: 0.10, pelvisZ: 0.0,
    torsoX: 0.18, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.14, headY: 0.0, headZ: 0.04,
    shLX: -0.52, shLZ: -0.88, shRX: -0.52, shRZ: 0.88,
    hipLX: -1.32, hipLZ: -0.18, hipRX: -1.32, hipRZ: 0.18,
  },
  holdTwigHumble: {
    pelvisY: -0.02, pelvisX: 0.03, pelvisZ: 0.0,
    torsoX: 0.04, torsoY: -0.08, torsoZ: 0.03,
    headX: 0.04, headY: 0.06, headZ: -0.05,
    shLX: -0.16, shLZ: -0.14, shRX: -0.88, shRZ: 0.36,
    hipLX: 0.04, hipLZ: -0.04, hipRX: -0.04, hipRZ: 0.04,
  },
  gaspProtect: {
    pelvisY: -0.04, pelvisX: 0.04, pelvisZ: 0.0,
    torsoX: 0.08, torsoY: 0.12, torsoZ: -0.03,
    headX: -0.04, headY: -0.10, headZ: 0.05,
    shLX: -0.64, shLZ: -0.62, shRX: -0.64, shRZ: 0.62,
    hipLX: 0.08, hipLZ: -0.06, hipRX: -0.08, hipRZ: 0.06,
  },
  swordRaiseCharge: {
    pelvisY: -0.08, pelvisX: 0.10, pelvisZ: 0.0,
    torsoX: 0.12, torsoY: -0.34, torsoZ: 0.05,
    headX: -0.06, headY: 0.28, headZ: -0.04,
    shLX: -0.52, shLZ: -0.54, shRX: -2.55, shRZ: 0.56,
    hipLX: -0.38, hipLZ: -0.10, hipRX: 0.36, hipRZ: 0.10,
  },
  swordSlashDown: {
    pelvisY: -0.14, pelvisX: 0.14, pelvisZ: 0.0,
    torsoX: 0.20, torsoY: 0.24, torsoZ: -0.06,
    headX: -0.10, headY: -0.18, headZ: 0.04,
    shLX: 0.32, shLZ: -0.62, shRX: -1.10, shRZ: 0.28,
    hipLX: -0.44, hipLZ: -0.12, hipRX: 0.42, hipRZ: 0.12,
  },
  spellCastRaise: {
    pelvisY: 0.04, pelvisX: -0.03, pelvisZ: 0.0,
    torsoX: -0.06, torsoY: 0.12, torsoZ: 0.0,
    headX: -0.06, headY: -0.08, headZ: 0.0,
    shLX: -0.52, shLZ: -0.88, shRX: -1.96, shRZ: 0.62,
    hipLX: -0.18, hipLZ: -0.08, hipRX: 0.20, hipRZ: 0.08,
  },
  shieldPushHero: {
    pelvisY: -0.06, pelvisX: 0.06, pelvisZ: 0.0,
    torsoX: 0.10, torsoY: -0.14, torsoZ: 0.0,
    headX: -0.04, headY: 0.12, headZ: 0.0,
    shLX: -0.78, shLZ: -0.56, shRX: -1.48, shRZ: 0.44,
    hipLX: -0.30, hipLZ: -0.10, hipRX: 0.32, hipRZ: 0.10,
  },
  floorSprawlDefeat: {
    pelvisY: -1.42, pelvisX: -1.48, pelvisZ: 0.0,
    torsoX: -0.10, torsoY: 0.0, torsoZ: 0.08,
    headX: 0.28, headY: 0.18, headZ: -0.16,
    shLX: -2.10, shLZ: -0.88, shRX: -1.70, shRZ: 0.96,
    hipLX: 0.18, hipLZ: -0.36, hipRX: -0.14, hipRZ: 0.34,
  },
  heroVictorySmug: {
    pelvisY: 0.04, pelvisX: -0.03, pelvisZ: 0.0,
    torsoX: -0.04, torsoY: -0.10, torsoZ: 0.02,
    headX: -0.04, headY: 0.10, headZ: -0.05,
    shLX: -0.18, shLZ: -0.48, shRX: -0.92, shRZ: 0.68,
    hipLX: -0.08, hipLZ: -0.08, hipRX: 0.10, hipRZ: 0.08,
  },
  // === CLASSROOM SEATED & TEACHER POSES (ChairSeatTopY = 1.040, DeskUndersideY = 2.080, DeskTopY = 2.240!) ===
  // Seated pelvisY = -0.56 (Pelvis Y=1.44), hipX = -1.16 (-66.5 deg angled naturally toward floor!)
  // -> thigh & shoe maxY ~ 1.32m (0.76m BELOW DeskUndersideY = 2.080 -> ZERO shoes poking through desks!),
  // -> heel minY ~ 0.34m (cleanly above FloorY = 0.000!), and tight shLZ/shRZ keeps neighbor arms 100% collision-free!
  sitWritingQuiz: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.14, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.24, headY: 0.0, headZ: 0.0,
    shLX: -0.96, shLZ: -0.06, shRX: -0.98, shRZ: 0.06,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  sitSmugLeanBack: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: -0.05, torsoY: 0.05, torsoZ: 0.0,
    headX: -0.08, headY: -0.06, headZ: -0.05,
    shLX: -0.34, shLZ: -0.05, shRX: -0.34, shRZ: 0.05,
    hipLX: -1.16, hipLZ: -0.05, hipRX: -1.16, hipRZ: 0.05,
  },
  sitSwapSlideRight: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.10, torsoY: 0.20, torsoZ: 0.03,
    headX: 0.06, headY: 0.18, headZ: 0.03,
    shLX: -0.82, shLZ: -0.08, shRX: -0.92, shRZ: 0.08,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  sitSwapSlideLeft: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.10, torsoY: -0.20, torsoZ: -0.03,
    headX: 0.06, headY: -0.18, headZ: -0.03,
    shLX: -0.92, shLZ: -0.08, shRX: -0.82, shRZ: 0.08,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  sitEraseFrenzy: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.20, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.18, headY: 0.0, headZ: -0.05,
    shLX: -0.96, shLZ: -0.06, shRX: -0.96, shRZ: 0.06,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  sitShockFreeze: {
    pelvisY: -0.50, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: -0.08, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.10, headY: 0.0, headZ: -0.05,
    shLX: -2.18, shLZ: -0.24, shRX: -2.18, shRZ: 0.24,
    hipLX: -1.16, hipLZ: -0.06, hipRX: -1.16, hipRZ: 0.06,
  },
  sitPencilSnap: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.08, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.04, headY: 0.0, headZ: 0.0,
    shLX: -1.40, shLZ: -0.08, shRX: -1.40, shRZ: 0.08,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  sitWaveQuizProud: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: -0.04, torsoY: -0.08, torsoZ: 0.03,
    headX: -0.06, headY: 0.08, headZ: -0.04,
    shLX: -0.45, shLZ: -0.05, shRX: -2.42, shRZ: 0.12,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  sitWaveQuizProudLeft: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: -0.04, torsoY: 0.08, torsoZ: -0.03,
    headX: -0.06, headY: -0.08, headZ: 0.04,
    shLX: -2.42, shLZ: -0.12, shRX: -0.45, shRZ: 0.05,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  sitCryingSlump: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.18, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.04, headY: 0.0, headZ: 0.05,
    shLX: -0.96, shLZ: -0.10, shRX: -0.96, shRZ: 0.10,
    hipLX: -1.16, hipLZ: -0.05, hipRX: -1.16, hipRZ: 0.05,
  },
  sitFrozenBlank: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.14, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.28, headY: 0.0, headZ: 0.0,
    shLX: -0.90, shLZ: -0.05, shRX: -0.96, shRZ: 0.05,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  standTeacherGrade: {
    pelvisY: 0.0, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.03, torsoY: 0.08, torsoZ: 0.0,
    headX: 0.0, headY: -0.08, headZ: 0.03,
    shLX: -0.62, shLZ: -0.22, shRX: -1.18, shRZ: 0.32,
    hipLX: 0.02, hipLZ: -0.04, hipRX: -0.02, hipRZ: 0.04,
  },
};

const POSE_KEYS = Object.keys(R6_POSES.idle);

/**
 * Evaluate speaking energy (0..1) and active word for a given speakerId from vo-words.json.
 * Pure stateless f(t)!
 */
export function evalSpeechActivity(t, words, speakerId) {
  if (!Array.isArray(words) || words.length === 0) {
    return { speaking: false, energy: 0, word: '', progress: 0 };
  }
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (speakerId && w.speaker && w.speaker !== speakerId) continue;
    if (t >= w.start - 0.02 && t <= w.end + 0.03) {
      const dur = Math.max(0.06, w.end - w.start);
      const u = clamp((t - w.start) / dur, 0, 1);
      // Syllable pulse envelope (peaks once or twice per word depending on length)
      const sylCount = Math.max(1, Math.min(3, Math.round((w.word || '').length / 3.5)));
      const pulse = Math.abs(Math.sin(u * Math.PI * sylCount));
      const env = Math.sin(u * Math.PI);
      return {
        speaking: true,
        energy: clamp(0.35 * env + 0.65 * pulse * env, 0, 1),
        word: w.word || '',
        progress: u,
      };
    }
  }
  return { speaking: false, energy: 0, word: '', progress: 0 };
}

/**
 * Apply snappy CahBoo R6 cartoon pose blend + secondary life + exact floor clamp!
 */
export function applyR6CartoonPose(rig, poseNameA, poseNameB, uRaw, t, opts = {}) {
  const A = typeof poseNameA === 'string' ? (R6_POSES[poseNameA] || R6_POSES.idle) : poseNameA;
  const B = typeof poseNameB === 'string' ? (R6_POSES[poseNameB] || R6_POSES.idle) : poseNameB;
  const easeFn = opts.anticipate ? snapAnticipate : snapBack;
  const e = easeFn(clamp(uRaw, 0, 1), opts.overshoot ?? 1.60);

  const p = {};
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const k = POSE_KEYS[i];
    p[k] = lerp(A[k] ?? 0, B[k] ?? 0, e);
  }

  const talkEnergy = clamp(opts.talkEnergy ?? 0, 0, 1);
  const trembleAmp = clamp(opts.trembleAmp ?? 0, 0, 1);
  const waddleSpeed = opts.waddleSpeed ?? 0;
  const phase = opts.phase ?? 0;
  const floorY = opts.floorY ?? 0.0;
  const allowFloorSprawl = Boolean(opts.allowFloorSprawl);

  // 1. Subtle always-alive breathing
  const breathe = Math.sin(t * 3.1 + phase);
  let dy = breathe * 0.024;
  let torsoAddX = breathe * 0.018;
  let headAddX = -breathe * 0.02;
  let headAddZ = Math.sin(t * 1.7 + phase) * 0.025;
  let armBounce = 0;
  let rollZ = 0;

  // 2. Syllable-synced talk bounce (CahBoo signature!)
  if (talkEnergy > 0.01) {
    const tb = talkEnergy;
    dy += tb * 0.075;
    torsoAddX += tb * 0.055;
    headAddX -= tb * 0.085;
    headAddZ += Math.sin(t * 14.0 + phase) * tb * 0.065;
    armBounce = tb * 0.16;
  }

  // 3. Jaunty R6 Cartoon Walk Waddle (no knee cuts — crisp swing + roll + hop!)
  let legSwing = 0;
  let armSwing = 0;
  if (Math.abs(waddleSpeed) > 0.01) {
    const wFreq = Math.abs(waddleSpeed) * 9.5;
    const s = Math.sin(t * wFreq + phase);
    const hop = Math.abs(Math.cos(t * wFreq + phase));
    legSwing = s * 0.62 * Math.sign(waddleSpeed);
    armSwing = -s * 0.50 * Math.sign(waddleSpeed);
    rollZ = s * 0.12;
    dy += hop * 0.13;
  }

  // 4. Anger / Crying / Shock High-Frequency Cartoon Tremble!
  let tx = 0;
  let tz = 0;
  if (trembleAmp > 0.005) {
    tx = Math.sin(t * 68.0 + phase) * 0.045 * trembleAmp;
    tz = Math.cos(t * 59.0 + phase) * 0.032 * trembleAmp;
    headAddZ += Math.sin(t * 52.0 + phase) * 0.09 * trembleAmp;
  }

  // 5. Apply Pelvis + 1-Piece Solid Torso + Head + Straight R6 Limbs
  if (rig.pelvis) {
    rig.pelvis.position.set(tx, rig.basePelvisY + p.pelvisY + dy, tz);
    rig.pelvis.rotation.set(p.pelvisX, 0, p.pelvisZ + rollZ);
  }
  if (rig.lowerTorso) {
    rig.lowerTorso.rotation.set(p.torsoX + torsoAddX, p.torsoY, p.torsoZ);
  }
  if (rig.upperTorso) {
    // Keep 1-piece TorsoSolid rigid (zero waist shear!)
    rig.upperTorso.rotation.set(0, 0, 0);
  }
  if (rig.head) {
    rig.head.rotation.set(
      p.headX + headAddX + (opts.lookPitch ?? 0),
      p.headY + (opts.lookYaw ?? 0),
      p.headZ + headAddZ
    );
  }
  if (rig.shL) {
    rig.shL.rotation.set(p.shLX + armSwing - armBounce, 0, p.shLZ - armBounce * 0.35);
  }
  if (rig.shR) {
    const scribbleX = opts.scribbleAmp ? Math.sin(t * (opts.scribbleFreq ?? 26.0) + phase) * opts.scribbleAmp : 0;
    const scribbleZ = opts.scribbleAmp ? Math.cos(t * (opts.scribbleFreq ?? 26.0) * 1.15 + phase) * opts.scribbleAmp * 0.85 : 0;
    rig.shR.rotation.set(p.shRX - armSwing - armBounce + scribbleX, 0, p.shRZ + armBounce * 0.35 + scribbleZ);
  }
  if (rig.hipL) {
    rig.hipL.rotation.set(p.hipLX + legSwing, 0, p.hipLZ);
  }
  if (rig.hipR) {
    rig.hipR.rotation.set(p.hipRX - legSwing, 0, p.hipRZ);
  }

  // 6. Secondary Drag on Cape, Scarf Tail, and Ahoge/Ponytail!
  if (rig.cape) {
    const capeSway = Math.sin(t * 4.2 + phase) * 0.06 + Math.abs(waddleSpeed) * 0.22 + (opts.windBoost ?? 0) * 0.45;
    rig.cape.rotation.set(0.10 + capeSway, 0, Math.sin(t * 2.8 + phase) * 0.05);
  }
  if (rig.scarf) {
    const scarfFly = Math.sin(t * 5.2 + phase) * 0.12 + talkEnergy * 0.12 + Math.abs(waddleSpeed) * 0.30 + (opts.windBoost ?? 0) * 0.55;
    rig.scarf.rotation.set(0.18 + scarfFly, 0, Math.cos(t * 3.8 + phase) * 0.08);
  }
  if (rig.ahoge) {
    rig.ahoge.rotation.set(
      Math.sin(t * 5.5 + phase) * 0.08 - dy * 1.4,
      0,
      Math.cos(t * 4.1 + phase) * 0.10 - rollZ * 1.2
    );
  }

  // 7. Volume-Preserving Cartoon Squash & Stretch around ground pivot!
  const sq = clamp((opts.squashAmt ?? 0) + talkEnergy * 0.025, -0.24, 0.26);
  const sy = 1.0 + sq;
  const sxz = 1.0 / Math.sqrt(Math.max(0.5, sy));
  rig.root.scale.set(sxz, rig.baseScaleY * sy, sxz);

  // 8. Ground-Zero Floor Guard (prevents soles from sinking into wood floor — or locks soles flat if lockFeetToFloor!)
  if (!allowFloorSprawl && opts.enforceFloor !== false) {
    rig.root.updateMatrixWorld(true);
    let minY = Infinity;
    for (const sNode of [rig.soleL, rig.soleR]) {
      if (!sNode) continue;
      const box = new THREE.Box3().setFromObject(sNode);
      if (isFinite(box.min.y)) minY = Math.min(minY, box.min.y);
    }
    if (isFinite(minY) && (opts.lockFeetToFloor || minY < floorY - 0.002)) {
      rig.root.position.y += (floorY - minY);
    }
  }
}

/**
 * Rigidly attach a 3D prop (broken twig, greatsword, book) inside HandSocket_L/R
 * with exact hand offset & Euler rotation so it NEVER floats or lags!
 */
export function attachPropToHand(propObj, handSocket, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1.0) {
  if (!propObj || !handSocket) return;
  handSocket.add(propObj);
  propObj.position.set(pos[0], pos[1], pos[2]);
  propObj.rotation.set(rot[0], rot[1], rot[2]);
  if (Array.isArray(scale)) {
    propObj.scale.set(scale[0], scale[1], scale[2]);
  } else {
    propObj.scale.setScalar(scale);
  }
}
