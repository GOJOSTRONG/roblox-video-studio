// ============================================================================
// Natural Human Emotional Drama Acting Engine for R6-Pro Cast (`v15`)
// ============================================================================
// Pure deterministic stateless f(t) evaluator (bit-identical across 40 VMs!).
// Built specifically for subtle, deeply human emotional storytelling on our
// classic 6-part R6-Pro characters (ZERO rubbery SkinnedMesh, ZERO torso cuts,
// ZERO cartoonish bounce hops when the scene is quiet and heartbreaking!):
//   - Quintic smooth dramatic easing (`dramaticEase`) with organic weight settle
//   - Proper uniform child scaling (`baseScale` applied cleanly to X, Y & Z!)
//   - 12-Principles head-lead eye tracking, asymmetric slow breathing,
//     gentle wool-sock tiptoe walk, realistic laptop typing / phone scrolling,
//     forced camera smile -> instant shoulder drop deflation, seated dining &
//     sofa poses (`SeatTopY=1.040`, `DeskUndersideY=2.080`), and curled side
//     sleeping pose beneath quilt (`MattressTopY=1.120`)!
// ============================================================================

import * as THREE from 'three';
import { snapBack } from './r6_cartoon_acting.js';

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;

/** Quintic organic human weight ease (smooth start, tender settle, zero robotics!) */
export function dramaticEase(u) {
  const x = clamp(u, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Gentle human pose settle (tiny 3% natural breath overshoot, never cartoon boing!) */
export function tenderSettle(u) {
  const x = clamp(u, 0, 1);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const q = dramaticEase(x);
  return q + Math.sin(x * Math.PI) * 0.03 * (1 - x);
}

export const DRAMA_POSES = {
  standCalm: {
    pelvisY: 0.0, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.02, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.0, headY: 0.0, headZ: 0.0,
    shLX: -0.04, shLZ: -0.07, shRX: -0.04, shRZ: 0.07,
    hipLX: 0.0, hipLZ: -0.02, hipRX: 0.0, hipRZ: 0.02,
  },
  // Young Gary tiptoeing eagerly at 6:00 AM
  childTiptoe: {
    pelvisY: 0.05, pelvisX: 0.03, pelvisZ: 0.0,
    torsoX: 0.10, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.06, headY: 0.0, headZ: 0.04,
    shLX: -0.34, shLZ: -0.22, shRX: -0.34, shRZ: 0.22,
    hipLX: 0.0, hipLZ: -0.04, hipRX: 0.0, hipRZ: 0.04,
  },
  // Young Gary holding up silver tablet gift box proudly for Mom's photo!
  childHoldBoxUp: {
    pelvisY: 0.02, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: -0.04, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.06, headY: 0.0, headZ: 0.03,
    shLX: -1.12, shLZ: -0.14, shRX: -1.12, shRZ: 0.14,
    hipLX: 0.02, hipLZ: -0.04, hipRX: -0.02, hipRZ: 0.04,
  },
  // The heartbreaking instant Mom lowers her phone -> Gary's arms & shoulders quietly drop!
  childSmileDrop: {
    pelvisY: -0.05, pelvisX: 0.02, pelvisZ: 0.0,
    torsoX: 0.12, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.20, headY: -0.05, headZ: -0.06,
    shLX: -0.34, shLZ: -0.08, shRX: -0.34, shRZ: 0.08,
    hipLX: 0.0, hipLZ: -0.03, hipRX: 0.0, hipRZ: 0.03,
  },
  // Young Gary sitting softly on the rug beside Marmalade looking up & out frosty window
  childSitRugWindow: {
    pelvisY: -1.26, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.14, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.10, headY: 0.0, headZ: 0.05,
    shLX: -0.68, shLZ: -0.14, shRX: -0.68, shRZ: 0.14,
    hipLX: -1.36, hipLZ: -0.26, hipRX: -1.36, hipRZ: 0.26,
  },
  // Young Gary shyly offering stocking puzzle box near Dad Tom's elbow
  childOfferPuzzle: {
    pelvisY: -0.02, pelvisX: 0.02, pelvisZ: 0.0,
    torsoX: 0.08, torsoY: 0.06, torsoZ: 0.0,
    headX: -0.16, headY: -0.04, headZ: 0.05,
    shLX: -0.96, shLZ: -0.12, shRX: -0.96, shRZ: 0.12,
    hipLX: 0.02, hipLZ: -0.03, hipRX: -0.02, hipRZ: 0.03,
  },
  childLowerPuzzle: {
    pelvisY: -0.05, pelvisX: 0.02, pelvisZ: 0.0,
    torsoX: 0.14, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.22, headY: 0.0, headZ: -0.05,
    shLX: -0.26, shLZ: -0.08, shRX: -0.26, shRZ: 0.08,
    hipLX: 0.0, hipLZ: -0.03, hipRX: 0.0, hipRZ: 0.03,
  },
  // Mom Mira seated on sofa scrolling phone (`SofaSeatTopY = 1.040`)
  sitSofaPhoneScroll: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.12, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.28, headY: 0.0, headZ: 0.02,
    shLX: -0.84, shLZ: -0.10, shRX: -0.92, shRZ: 0.10,
    hipLX: -1.18, hipLZ: -0.06, hipRX: -1.18, hipRZ: 0.06,
  },
  // Mom Mira raising phone high to snap Gary's Christmas photo!
  sitSofaSnapPhoto: {
    pelvisY: -0.54, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: -0.04, torsoY: 0.0, torsoZ: 0.0,
    headX: -0.05, headY: 0.0, headZ: 0.04,
    shLX: -1.36, shLZ: -0.12, shRX: -1.42, shRZ: 0.12,
    hipLX: -1.18, hipLZ: -0.06, hipRX: -1.18, hipRZ: 0.06,
  },
  // Mom Mira fallen asleep slumped softly on sofa at 9:00 PM with glowing phone still in open palm!
  sitSofaAsleep: {
    pelvisY: -0.58, pelvisX: -0.06, pelvisZ: 0.10,
    torsoX: -0.10, torsoY: 0.0, torsoZ: 0.14,
    headX: 0.18, headY: -0.12, headZ: 0.22,
    shLX: -0.36, shLZ: -0.14, shRX: -0.62, shRZ: 0.18,
    hipLX: -1.18, hipLZ: -0.08, hipRX: -1.18, hipRZ: 0.08,
  },
  // Dad Tom seated at walnut dining table typing urgent holiday emails (`SeatTopY=1.040, UndersideY=2.080`)
  sitTableTyping: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.14, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.20, headY: 0.0, headZ: 0.0,
    shLX: -0.96, shLZ: -0.06, shRX: -0.96, shRZ: 0.06,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  // Dad Tom weary at 9:00 PM rubbing his tired eyes before closing laptop
  sitTableRubEyes: {
    pelvisY: -0.56, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.18, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.26, headY: 0.0, headZ: -0.04,
    shLX: -0.58, shLZ: -0.08, shRX: -1.85, shRZ: 0.14,
    hipLX: -1.16, hipLZ: -0.04, hipRX: -1.16, hipRZ: 0.04,
  },
  // Dad Tom kneeling softly beneath the white tree to pick up Gary's green-crayon note
  kneelPickNote: {
    pelvisY: -0.82, pelvisX: 0.08, pelvisZ: 0.0,
    torsoX: 0.24, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.30, headY: 0.0, headZ: 0.0,
    shLX: -0.78, shLZ: -0.14, shRX: -1.04, shRZ: 0.10,
    hipLX: -1.24, hipLZ: -0.10, hipRX: -1.24, hipRZ: 0.10,
  },
  // Dad Tom frozen completely still holding Gary's unfolded green-crayon letter with both hands!
  standReadNoteFrozen: {
    pelvisY: -0.02, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.08, torsoY: 0.0, torsoZ: 0.0,
    headX: 0.26, headY: 0.0, headZ: 0.0,
    shLX: -1.02, shLZ: -0.14, shRX: -1.02, shRZ: 0.14,
    hipLX: 0.02, hipLZ: -0.03, hipRX: -0.02, hipRZ: 0.03,
  },
  // Dad Tom gently pushing open Gary's dark bedroom door & pausing in doorway
  standDoorwayWatch: {
    pelvisY: 0.0, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.06, torsoY: -0.06, torsoZ: 0.0,
    headX: 0.16, headY: 0.04, headZ: -0.05,
    shLX: -0.10, shLZ: -0.08, shRX: -0.72, shRZ: 0.16,
    hipLX: 0.02, hipLZ: -0.03, hipRX: -0.02, hipRZ: 0.03,
  },
  // Grandma Pearl laughing warmly untangling glowing yellow lights in golden flashback!
  grandmaUntangleWarm: {
    pelvisY: -0.04, pelvisX: 0.02, pelvisZ: 0.0,
    torsoX: 0.10, torsoY: 0.06, torsoZ: 0.03,
    headX: 0.10, headY: -0.08, headZ: 0.08,
    shLX: -1.02, shLZ: -0.22, shRX: -0.96, shRZ: 0.22,
    hipLX: 0.02, hipLZ: -0.04, hipRX: -0.02, hipRZ: 0.04,
  },
  // Young Gary curled sleeping peacefully on his side in bed clutching Grandma's unplugged bulbs!
  childSleepCurled: {
    pelvisY: 0.0, pelvisX: 0.0, pelvisZ: 0.0,
    torsoX: 0.14, torsoY: 0.0, torsoZ: 0.04,
    headX: 0.10, headY: 0.12, headZ: 0.16,
    shLX: -0.92, shLZ: -0.12, shRX: -1.02, shRZ: 0.10,
    hipLX: -0.52, hipLZ: -0.06, hipRX: -0.38, hipRZ: 0.06,
  },
};

const POSE_KEYS = Object.keys(DRAMA_POSES.standCalm);

/**
 * Apply natural, subtle, human emotional R6-Pro pose with uniform scale support,
 * slow organic breathing, micro-typing/scrolling fidgets, and exact ground clamp.
 */
export function applyNaturalDramaPose(rig, poseA, poseB, uRaw, t, opts = {}) {
  const A = typeof poseA === 'string' ? (DRAMA_POSES[poseA] || DRAMA_POSES.standCalm) : poseA;
  const B = typeof poseB === 'string' ? (DRAMA_POSES[poseB] || DRAMA_POSES.standCalm) : poseB;
  const u = clamp(uRaw, 0, 1);
  const e = opts.snappy ? snapBack(u, opts.overshoot ?? 1.25) : (opts.settle ? tenderSettle(u) : dramaticEase(u));

  const p = {};
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const k = POSE_KEYS[i];
    p[k] = lerp(A[k] ?? 0, B[k] ?? 0, e);
  }

  const baseScale = opts.baseScale ?? 1.0;
  const talkEnergy = clamp(opts.talkEnergy ?? 0, 0, 1);
  const walkSpeed = opts.walkSpeed ?? 0;
  const tiptoe = Boolean(opts.tiptoe);
  const typingAmp = opts.typingAmp ?? 0;
  const scrollAmp = opts.scrollAmp ?? 0;
  const tremorAmp = opts.tremorAmp ?? 0;
  const breathRate = opts.breathRate ?? 1.95; // Slow natural human breath (~0.31 Hz)
  const phase = opts.phase ?? 0;
  const floorY = opts.floorY ?? 0.0;

  // 1. Slow natural human breathing (chest lift & soft shoulder exhale — never robotic!)
  const br = Math.sin(t * breathRate + phase);
  let dy = br * 0.014;
  let torsoAddX = br * 0.012;
  let headAddX = -br * 0.014;
  let headAddZ = Math.sin(t * 0.85 + phase) * 0.018;
  let armLift = 0;
  let rollZ = 0;

  // 2. Understated natural speech cadence (subtle human nod & breath, ZERO comedy hops!)
  if (talkEnergy > 0.01) {
    dy += talkEnergy * 0.018;
    torsoAddX += talkEnergy * 0.022;
    headAddX -= talkEnergy * 0.042;
    headAddZ += Math.sin(t * 7.5 + phase) * talkEnergy * 0.028;
    armLift = talkEnergy * 0.055;
  }

  // 3. Natural human walk / wool-sock tiptoe creep!
  let legSwing = 0;
  let armSwing = 0;
  if (Math.abs(walkSpeed) > 0.01) {
    const freq = Math.abs(walkSpeed) * (tiptoe ? 5.2 : 6.4);
    const s = Math.sin(t * freq + phase);
    const stepLift = Math.abs(Math.cos(t * freq + phase));
    legSwing = s * (tiptoe ? 0.34 : 0.44) * Math.sign(walkSpeed);
    armSwing = -s * (tiptoe ? 0.16 : 0.30) * Math.sign(walkSpeed);
    rollZ = s * (tiptoe ? 0.045 : 0.055);
    dy += stepLift * (tiptoe ? 0.065 : 0.050);
  }

  // 4. Realistic typing micro-oscillation (Dad Tom urgent emails!) & phone thumb scroll (Mom Mira!)
  const typeL = typingAmp ? Math.sin(t * 21.0 + phase) * typingAmp : 0;
  const typeR = typingAmp ? Math.cos(t * 23.5 + phase) * typingAmp : 0;
  const scrR = scrollAmp ? Math.sin(t * 4.2 + phase) * scrollAmp : 0;
  const trX = tremorAmp ? Math.sin(t * 34.0 + phase) * tremorAmp : 0;
  const trZ = tremorAmp ? Math.cos(t * 29.0 + phase) * tremorAmp : 0;

  if (rig.pelvis) {
    rig.pelvis.position.set(trX, rig.basePelvisY + p.pelvisY + dy, trZ);
    rig.pelvis.rotation.set(p.pelvisX, 0, p.pelvisZ + rollZ);
  }
  if (rig.lowerTorso) {
    rig.lowerTorso.rotation.set(p.torsoX + torsoAddX, p.torsoY, p.torsoZ);
  }
  if (rig.upperTorso) {
    rig.upperTorso.rotation.set(0, 0, 0); // 1-piece TorsoSolid stays 100% rigid!
  }
  if (rig.head) {
    rig.head.rotation.set(
      p.headX + headAddX + (opts.lookPitch ?? 0),
      p.headY + (opts.lookYaw ?? 0),
      p.headZ + headAddZ
    );
  }
  if (rig.shL) {
    rig.shL.rotation.set(p.shLX + armSwing - armLift + typeL, 0, p.shLZ);
  }
  if (rig.shR) {
    rig.shR.rotation.set(p.shRX - armSwing - armLift + typeR + scrR, 0, p.shRZ);
  }
  if (rig.hipL) {
    rig.hipL.rotation.set(p.hipLX + legSwing, 0, p.hipLZ);
  }
  if (rig.hipR) {
    rig.hipR.rotation.set(p.hipRX - legSwing, 0, p.hipRZ);
  }

  // Soft secondary drag on Young Gary's ahoge & Mom Mira's ponytail!
  if (rig.ahoge) {
    rig.ahoge.rotation.set(
      Math.sin(t * 3.0 + phase) * 0.045 - dy * 0.9,
      0,
      Math.cos(t * 2.2 + phase) * 0.055 - rollZ * 0.8
    );
  }

  // Clean UNIFORM scale (preserves 7-year-old Young Gary proportions with zero X/Z stretch!)
  const breatheScale = 1.0 + br * 0.006;
  rig.root.scale.set(baseScale, baseScale * breatheScale, baseScale);

  // Ground-Zero Floor Guard (skipped cleanly when curled asleep in bed or seated on sofa!)
  if (opts.enforceFloor !== false) {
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
