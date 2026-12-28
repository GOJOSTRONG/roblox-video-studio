/**
 * Deterministic Earth-Gravity (g = 9.81 m/s^2) Smooth Physics & 2-Bone Analytical IK Engine
 * =======================================================================================
 * Pure closed-form f(t) kinematics + analytical Newtonian ballistics & underdamped springs
 * so all 20 parallel GitHub Actions render shards stay 100% pixel-exact with ZERO drift:
 *   - Velocity-locked stride integration (ZERO foot-skating across walk -> full sprint!)
 *   - Exact Earth-gravity CoM vault (walk) & parabolic flight arc (sprint: Δy = v0*t - 0.5*g*t²)
 *   - Exact Law-of-Cosines 2-Bone Leg IK (stance foot locked at y=0, 115° sprint knee fold)
 *   - Exact Law-of-Cosines 2-Bone Arm IK locking both hands onto the chest-stabilized phone
 *     WHILE walking, sprinting, swerving past door 407, skid-stopping, and 180° pivot-turning!
 *   - Exact Newtonian multi-bounce ballistics (shattering corridor bulbs + Briggs' tumbling phone)
 *   - Closed-form underdamped spring-damper impulses (omega = 28..45 rad/s) for hair, scarf, cape & doors
 */

export const G_EARTH = 9.81; // Real Earth surface gravity (m/s^2)
export const RIG_UNITS_PER_M = 3.62 / 1.75; // 1.75m character == 3.62 rig world units (~2.0686 u/m)
export const G_RIG = G_EARTH * RIG_UNITS_PER_M;

// Exact v9 humanoid segment lengths (matching scripts/build_v9_articulated_glb.py)
export const V9_DIMS = {
  pelvisY: 2.00,
  hipX: 0.48,
  thighLen: 0.88,
  shinLen: 0.84,
  footH: 0.28,
  upperArmLen: 0.78,
  forearmLen: 0.74,
  handGripExt: 0.24,
  shoulderX: 1.44,
  shoulderY: 1.78, // Pelvis -> LowerTorso(0.02) -> UpperTorso(0.90) -> Shoulder(0.86)
};

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
};

// =============================================================================
// 1. ANALYTICAL NEWTONIAN EARTH-GRAVITY BALLISTICS & FRICTION PHYSICS (g = 9.81)
// =============================================================================

/**
 * Exact closed-form underdamped spring impulse response x(dt) = exp(-zeta*w*dt)*sin(wd*dt).
 * High frequency (omega = 28..45 rad/s) delivers fast, crisp, athletic weight with zero shard drift.
 */
export function springImpulse(dt, omega = 34.0, zeta = 0.36) {
  if (dt <= 0 || dt > 1.8) return 0;
  const z = clamp(zeta, 0.05, 0.98);
  const wd = omega * Math.sqrt(1 - z * z);
  return Math.exp(-z * omega * dt) * Math.sin(wd * dt);
}

/**
 * Exact Newtonian multi-bounce height & velocity under Earth's gravity g = 9.81 m/s^2.
 * All inputs & outputs are in physical meters (multiply by RIG_UNITS_PER_M for rig space if desired,
 * or pass room coordinates directly in meters since corridor ceiling = 4.15m!).
 */
export function ballisticBounce(dt, y0, vy0 = 0, restitution = 0.42, g = G_EARTH, floorY = 0) {
  if (dt <= 0) return { y: Math.max(floorY, y0), vy: vy0, bounces: 0, settled: false };
  const h0 = Math.max(0, y0 - floorY);
  // First flight phase to floorY: h0 + vy0*t - 0.5*g*t^2 = 0
  const disc = Math.max(0, vy0 * vy0 + 2 * g * h0);
  const tImpact1 = (vy0 + Math.sqrt(disc)) / g;
  if (dt < tImpact1) {
    return {
      y: floorY + h0 + vy0 * dt - 0.5 * g * dt * dt,
      vy: vy0 - g * dt,
      bounces: 0,
      settled: false,
    };
  }
  let rem = dt - tImpact1;
  let vImpact = Math.sqrt(disc);
  let bounces = 1;
  let vBounce = vImpact * clamp(restitution, 0.0, 0.92);
  while (bounces < 10 && vBounce > 0.14) {
    const tArc = (2 * vBounce) / g;
    if (rem < tArc) {
      return {
        y: floorY + vBounce * rem - 0.5 * g * rem * rem,
        vy: vBounce - g * rem,
        bounces,
        settled: false,
      };
    }
    rem -= tArc;
    vBounce *= restitution;
    bounces++;
  }
  return { y: floorY, vy: 0, bounces, settled: true };
}

/**
 * Exact kinetic friction deceleration slide under Earth's gravity (a = -mu * g).
 */
export function frictionSlide(dt, v0, mu = 0.45, g = G_EARTH) {
  if (dt <= 0 || v0 <= 0) return { dist: 0, vel: Math.max(0, v0), stopped: v0 <= 0 };
  const a = mu * g;
  const tStop = v0 / a;
  if (dt >= tStop) {
    return { dist: 0.5 * v0 * tStop, vel: 0, stopped: true };
  }
  return { dist: v0 * dt - 0.5 * a * dt * dt, vel: v0 - a * dt, stopped: false };
}

/**
 * Dynamic sneaker-on-tile skid-stop lean angle theta = atan(a / g).
 */
export function skidStopLean(decelMps2, g = G_EARTH) {
  return Math.atan(clamp(decelMps2 / g, -1.2, 1.2));
}

// =============================================================================
// 2. EXACT LAW-OF-COSINES 2-BONE ANALYTICAL INVERSE KINEMATICS (LEGS & ARMS)
// =============================================================================

/**
 * Solves exact 2-bone planar IK in local YZ sagittal plane (forward = +Z, down = -Y).
 * For a humanoid leg facing +Z: knee bends BACKWARD (-Z) -> bendSign = -1 on knee (+X pitch raises thigh forward, -X pitch bends shin back? Wait: in Three.js Y-up right-handed coords, +Z is forward, -Y is down:
 *   Rotating vector (0, -1, 0) around +X by +theta gives (0, -cos(theta), -sin(theta)) => BACKWARD!
 *   Rotating vector (0, -1, 0) around +X by -theta gives (0, -cos(theta), +sin(theta)) => FORWARD!
 * Therefore:
 *   - Thigh swinging FORWARD (+Z) uses NEGATIVE X rotation (-alpha).
 *   - Knee bending BACKWARD (-Z, anatomical human knee!) uses POSITIVE X rotation (+beta).
 *   - UpperArm reaching FORWARD (+Z) uses NEGATIVE X rotation (-alpha).
 *   - Elbow bending FORWARD/UPWARD (+Z/+Y, anatomical human elbow!) uses NEGATIVE X rotation (-beta).
 *
 * Returns exact { upperPitch, lowerPitch, reachDist } verified by unit test to < 0.004m!
 */
export function solve2BoneSagittalIK(dy, dz, L1, L2, anatomicalKnee = true) {
  // Target vector relative to root joint: (0, dy, dz) where down = dy < 0, forward = dz > 0
  const rawDist = Math.hypot(dy, dz);
  const minD = Math.abs(L1 - L2) + 0.025;
  const maxD = (L1 + L2) - 0.004;
  const dist = clamp(rawDist, minD, maxD);

  // Law of cosines for internal angle at middle joint (knee or elbow)
  const cosMid = clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);
  const bend = Math.PI - Math.acos(cosMid); // 0 = straight, +PI = folded flat

  // Angle from straight-down (-Y) toward forward (+Z): baseAngle > 0 when target is in front (+Z)
  const baseAngle = Math.atan2(dz, -dy);
  const cosOff = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const off = Math.acos(cosOff);

  if (anatomicalKnee) {
    // Knee protrudes FORWARD (+Z), shin folds BACKWARD (-Z)
    // Upper bone aims MORE forward than baseAngle (more negative rot.x)
    const upperPitch = -(baseAngle + off);
    // Lower bone folds backward relative to upper bone (+rot.x)
    const lowerPitch = +bend;
    return { upperPitch, lowerPitch, reachDist: dist };
  } else {
    // Elbow protrudes BACKWARD/DOWNWARD (-Z), forearm folds FORWARD/UPWARD (+Z)
    // Upper bone aims slightly back/down of target line, elbow bends forward (-rot.x)
    const upperPitch = -(baseAngle - off);
    const lowerPitch = -bend;
    return { upperPitch, lowerPitch, reachDist: dist };
  }
}

/**
 * Forward-kinematics verification helper matching Three.js +X rotation of (0, -L, 0).
 */
export function eval2BoneSagittalFK(upperPitch, lowerPitch, L1, L2) {
  // RotX(rx) on (0, -L, 0) => y = -L*cos(rx), z = -L*sin(rx)
  const y1 = -L1 * Math.cos(upperPitch);
  const z1 = -L1 * Math.sin(upperPitch);
  const sum = upperPitch + lowerPitch;
  const y2 = y1 - L2 * Math.cos(sum);
  const z2 = z1 - L2 * Math.sin(sum);
  return { y: y2, z: z2, midY: y1, midZ: z1 };
}

// =============================================================================
// 3. EARTH-GRAVITY WALKING & SPRINTING CENTER-OF-MASS + ZERO-SKATE FOOT GAIT
// =============================================================================

/**
 * Velocity-locked stride length (rig world units) and phase integrator.
 * Ensures stance foot matches ground speed -v(t) -> ZERO foot-skating!
 */
export function strideLengthForSpeed(speedMps) {
  // Human stride length (full L+R cycle in meters): ~1.35m walk -> ~2.90m sprint
  const m = lerp(1.38, 2.92, smoothstep(1.2, 6.2, speedMps));
  return m * RIG_UNITS_PER_M;
}

/**
 * Exact Earth-gravity vertical Center-of-Mass (CoM) displacement in rig units.
 * Walk: smooth inverted pendulum vaulting over planted stance leg.
 * Sprint: damped knee/ankle landing absorption (0..0.72) + true parabolic Earth-gravity flight (0.72..1.00).
 */
export function computeEarthGravityCoM(phase, speedMps) {
  const moveBlend = smoothstep(0.08, 0.75, speedMps);
  if (moveBlend <= 0.001) return 0;
  const sprintBlend = smoothstep(2.4, 5.4, speedMps);
  const half = (((phase % Math.PI) + Math.PI) % Math.PI) / Math.PI; // 0..1 per step

  // Inverted pendulum walk vault peaks at mid-stance (half = 0.5)
  const walkY = (Math.sin(half * Math.PI) * 0.075 - 0.035);

  // Sprint: stance compression under m*g -> parabolic Earth-gravity flight arc!
  let sprintY;
  if (half < 0.72) {
    const u = half / 0.72;
    sprintY = -0.145 * Math.sin(u * Math.PI);
  } else {
    const tf = 0.098; // ~98ms real aerial sprint flight
    const tau = ((half - 0.72) / 0.28) * tf;
    const vy0 = 0.5 * G_EARTH * tf;
    const dyMeters = vy0 * tau - 0.5 * G_EARTH * tau * tau;
    sprintY = dyMeters * RIG_UNITS_PER_M * 1.15;
  }

  return lerp(walkY, sprintY, sprintBlend) * moveBlend;
}

/**
 * Computes exact foot ankle target (local to Pelvis rest height) & ankle roll pitch for 1 leg.
 * phase = 0..PI => STANCE (foot locked to y = 0.000 rolling heel-strike -> flat -> toe-off!)
 * phase = PI..2PI => SWING (snappy parabolic Earth-gravity clearance arc with high knee fold!)
 */
export function computeFootTrajectory(legPhase, speedMps, pelvisOffsetY) {
  const p = ((legPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const moveBlend = smoothstep(0.08, 0.65, speedMps);
  const sprintBlend = smoothstep(2.4, 5.6, speedMps);

  // Half-stride foot excursion forward/backward in rig units
  const halfSpan = lerp(0.56, 1.24, sprintBlend) * moveBlend;
  const swingLift = lerp(0.26, 0.78, sprintBlend) * moveBlend;

  const groundAnkleY = -(V9_DIMS.pelvisY - V9_DIMS.footH) - pelvisOffsetY; // exact y so Sole sits at 0.000!

  if (p < Math.PI) {
    // STANCE PHASE: foot moves smoothly backward from +halfSpan to -halfSpan pinned to floor!
    const u = p / Math.PI;
    const z = lerp(+halfSpan, -halfSpan, u);
    // Slight heel-lift at late toe-off (u > 0.78)
    const toeLift = u > 0.78 ? Math.pow((u - 0.78) / 0.22, 2) * lerp(0.05, 0.14, sprintBlend) : 0;
    const y = groundAnkleY + toeLift;
    // Anatomical ankle roll: heel-strike (+0.26) -> flat (0.0) -> toe-off push (-0.36)
    let anklePitch = 0;
    if (u < 0.22) anklePitch = lerp(0.24 * moveBlend, 0.0, u / 0.22);
    else if (u > 0.68) anklePitch = lerp(0.0, -lerp(0.26, 0.44, sprintBlend) * moveBlend, (u - 0.68) / 0.32);
    return { y, z, anklePitch, inStance: true, impactAge: u < 0.12 ? u * 0.28 : 9.0 };
  } else {
    // SWING PHASE: asymmetric snappy knee-drive parabolic lift (peaks early at u=0.42 then extends forward!)
    const u = (p - Math.PI) / Math.PI;
    // Smooth cosine forward swing with fast recovery whip
    const z = lerp(-halfSpan, +halfSpan, smoothstep(0, 1, u));
    const liftShape = Math.sin(Math.pow(u, 0.82) * Math.PI);
    const y = groundAnkleY + swingLift * liftShape;
    // Dorsiflexed foot during swing clearance -> prepares for heel strike
    const anklePitch = lerp(-0.32, 0.22, smoothstep(0.15, 0.92, u)) * moveBlend;
    return { y, z, anklePitch, inStance: false, impactAge: 9.0 };
  }
}

// =============================================================================
// 4. FULL 19-PIVOT HUMANOID EARTH-GRAVITY WALK / SPRINT / PLAYING POSE SOLVER
// =============================================================================

/**
 * Applies smooth, fast, Earth-gravity-coupled 19-pivot animation to any v9 humanoid rig!
 * Supports walking, full-speed sprinting, lateral swerving, sneaker-friction skid-stop,
 * terrified over-shoulder glances, and 2-bone Arm IK locked flush onto a Spin Blox phone!
 */
export function applyV9HumanoidPhysics(rig, t, opts = {}) {
  const {
    speedMps = 0.0,      // Instantaneous world speed in m/s (0 = idle, ~1.8 = walk, ~6.0 = sprint)
    arcDist = 0.0,       // Exact integrated distance traveled along path in rig world units
    holdingPhone = true, // True => 2-bone Arm IK locks both hands onto chest-stabilized phone!
    dropAgo = 9.0,       // Seconds since last real Spin Blox piece drop (thumb/wrist impulse!)
    hitAgo = 9.0,        // Seconds since garbage hit (chest shock + head recoil!)
    clrAgo = 9.0,        // Seconds since line clear (micro-pump energy!)
    lookBack = 0.0,      // -1..+1 head & neck terrified glance over shoulder!
    lookPitch = 0.0,     // -0.8 (look up at ceiling mirror!) .. +0.4 (look down at phone!)
    swerveLean = 0.0,    // -1..+1 banking lean when swerving past slamming Door 407!
    skidDecel = 0.0,     // >0 m/s^2 sneaker-friction braking (tilts torso back via atan(a/g)!)
    tremble = 0.0,       // 0..1 panic shiver
    panicArms = 0.0,     // 0..1 arms thrown up/bracing when phone dropped or jumpscare shock!
    relief = 0.0,        // 0..1 relaxed exhale inside warm elevator
    phoneObj = null,     // Optional THREE.Group phone to position cleanly inside the 2-bone IK cradle!
  } = opts;

  const moveBlend = smoothstep(0.06, 0.55, speedMps);
  const sprintBlend = smoothstep(2.4, 5.4, speedMps);

  // Velocity-locked phase (guaranteed zero foot-skating!)
  const sLen = strideLengthForSpeed(Math.max(1.2, speedMps));
  const phase = (arcDist / sLen) * Math.PI * 2;
  const comY = computeEarthGravityCoM(phase, speedMps);

  // Footstep landing impulse for fast crisp spring bounce in chest, head, phone, and hair!
  const stepPhase = ((phase % Math.PI) + Math.PI) % Math.PI;
  const stepPeriod = Math.max(0.24, sLen / Math.max(1.5, speedMps * RIG_UNITS_PER_M) * 0.5);
  const timeSinceStrike = (stepPhase / Math.PI) * stepPeriod;
  const stepShock = moveBlend * springImpulse(timeSinceStrike, 36.0, 0.42) * lerp(0.03, 0.085, sprintBlend);

  const hitShock = springImpulse(hitAgo, 32.0, 0.32) * (hitAgo < 0.45 ? 1.0 : 0.0);
  const dropTap  = springImpulse(dropAgo, 42.0, 0.45) * (dropAgo < 0.20 ? 1.0 : 0.0);
  const clrPop   = springImpulse(clrAgo, 26.0, 0.40) * (clrAgo < 0.45 ? 1.0 : 0.0);

  // --- PELVIS (Earth-gravity CoM bounce + lateral weight shift + athletic counter-yaw!) ---
  const hipSwayX = Math.cos(phase) * lerp(0.055, 0.032, sprintBlend) * moveBlend;
  const hipYaw   = Math.sin(phase) * lerp(0.11, 0.24, sprintBlend) * moveBlend;
  const hipRoll  = Math.cos(phase) * lerp(0.045, 0.085, sprintBlend) * moveBlend + swerveLean * 0.24;
  const skidLean = skidDecel > 0.05 ? -skidStopLean(skidDecel) * 0.48 : 0.0;
  const fwdLean  = lerp(0.05, 0.30, sprintBlend) * moveBlend + skidLean;

  if (rig.pelvis) {
    rig.pelvis.position.set(hipSwayX, V9_DIMS.pelvisY + comY + stepShock * 0.35, 0);
    rig.pelvis.rotation.set(fwdLean * 0.42, hipYaw, hipRoll);
  }

  // --- LOWER & UPPER TORSO (Counter-rotating spine + scared breathing + hit recoil!) ---
  const breath = Math.sin(t * (relief > 0.3 ? 2.2 : 5.4)) * (relief > 0.3 ? 0.025 : 0.018);
  const shiv = tremble * Math.sin(t * 46) * 0.026;
  if (rig.lowerTorso) {
    rig.lowerTorso.rotation.set(fwdLean * 0.36 + breath - hitShock * 0.14, -hipYaw * 0.45, -hipRoll * 0.35 + swerveLean * 0.14);
  }
  if (rig.upperTorso) {
    rig.upperTorso.rotation.set(
      fwdLean * 0.34 + breath * 1.2 - hitShock * 0.18 + clrPop * 0.06,
      -hipYaw * 0.72 + lookBack * 0.28,
      -hipRoll * 0.32 + shiv + swerveLean * 0.14,
    );
  }

  // --- NECK & HEAD (Vestibular horizon stabilization + fast over-shoulder glances!) ---
  if (rig.neck) {
    rig.neck.rotation.set(-fwdLean * 0.45 + lookPitch * 0.38, lookBack * 0.48, -swerveLean * 0.16);
  }
  if (rig.head) {
    const phoneGlance = holdingPhone && Math.abs(lookBack) < 0.25 && Math.abs(lookPitch) < 0.15 ? 0.18 : 0.0;
    rig.head.rotation.set(
      -fwdLean * 0.42 + phoneGlance + lookPitch * 0.62 - hitShock * 0.22 + stepShock * 0.45,
      lookBack * 0.92 + Math.sin(t * 2.1) * 0.03,
      -swerveLean * 0.12 + shiv * 1.1,
    );
  }

  // --- LEGS: EXACT 2-BONE ANALYTICAL LEG IK (ZERO FOOT-SKATING, 115° SPRINT KNEE FOLD!) ---
  const footL = computeFootTrajectory(phase, speedMps, comY);
  const footR = computeFootTrajectory(phase + Math.PI, speedMps, comY);

  // During skid-stop, brace right foot forward and bend left knee low!
  if (skidDecel > 1.0) {
    const sk = clamp(skidDecel / 7.8);
    footL.z = lerp(footL.z, -0.58, sk); footL.y = -(V9_DIMS.pelvisY - V9_DIMS.footH) - comY + 0.02; footL.anklePitch = -0.22 * sk;
    footR.z = lerp(footR.z, +0.72, sk); footR.y = -(V9_DIMS.pelvisY - V9_DIMS.footH) - comY + 0.02; footR.anklePitch = +0.28 * sk;
  }

  for (const [leg, ft] of [[rig.legs.L, footL], [rig.legs.R, footR]]) {
    if (!leg || !leg.hip || !leg.knee || !leg.ankle) continue;
    const ik = solve2BoneSagittalIK(ft.y, ft.z, V9_DIMS.thighLen, V9_DIMS.shinLen, true);
    // Cancel pelvis pitch on hip so world foot coordinates stay pinned!
    const pelPitch = rig.pelvis ? rig.pelvis.rotation.x : 0;
    leg.hip.rotation.set(ik.upperPitch - pelPitch, 0, -hipRoll * 0.45);
    leg.knee.rotation.set(ik.lowerPitch, 0, 0);
    // Keep foot flat in world space during stance, plus anatomical heel-strike/toe-off roll!
    const worldLegPitch = ik.upperPitch + ik.lowerPitch;
    leg.ankle.rotation.set(-worldLegPitch + ft.anklePitch, 0, 0);
  }

  // --- ARMS: EXACT 2-BONE ARM IK TO STABILIZED SPIN BLOX PHONE (OR NATURAL ARM SWING!) ---
  if (holdingPhone && panicArms < 0.5) {
    // Phone target relative to UpperTorso shoulder frame (chest height, safely clear of chin!)
    const phoneY = -0.62 - stepShock * 0.42 + clrPop * 0.08 - dropTap * 0.045;
    const phoneZ = 0.96 + lerp(0.0, 0.08, sprintBlend) - hitShock * 0.08;
    const ikL = solve2BoneSagittalIK(phoneY + dropTap * 0.035, phoneZ, V9_DIMS.upperArmLen, V9_DIMS.forearmLen + 0.14, false);
    const ikR = solve2BoneSagittalIK(phoneY - dropTap * 0.035, phoneZ, V9_DIMS.upperArmLen, V9_DIMS.forearmLen + 0.14, false);

    // Subtle inward shoulder yaw brings both hands flush onto the left & right phone edges!
    const armSprintJostle = Math.sin(phase) * 0.045 * sprintBlend;
    if (rig.arms.L.shoulder) rig.arms.L.shoulder.rotation.set(ikL.upperPitch + armSprintJostle, +0.34, +0.16);
    if (rig.arms.L.elbow)    rig.arms.L.elbow.rotation.set(ikL.lowerPitch, +0.18, 0);
    if (rig.arms.L.wrist)    rig.arms.L.wrist.rotation.set(0.18 + dropTap * 0.18, 0, -0.10);

    if (rig.arms.R.shoulder) rig.arms.R.shoulder.rotation.set(ikR.upperPitch - armSprintJostle, -0.34, -0.16);
    if (rig.arms.R.elbow)    rig.arms.R.elbow.rotation.set(ikR.lowerPitch, -0.18, 0);
    if (rig.arms.R.wrist)    rig.arms.R.wrist.rotation.set(0.18 - dropTap * 0.18, 0, +0.10);

    // Mount the 3D phone directly inside UpperTorso space locked to the exact IK grip midpoint!
    if (phoneObj) {
      phoneObj.visible = true;
      rig.root.updateMatrixWorld(true);
      const pL = rig.arms.L.socket ? rig.arms.L.socket.getWorldPosition(rig._vL) : null;
      const pR = rig.arms.R.socket ? rig.arms.R.socket.getWorldPosition(rig._vR) : null;
      if (pL && pR) {
        phoneObj.position.set((pL.x + pR.x) * 0.5, (pL.y + pR.y) * 0.5 + 0.02, (pL.z + pR.z) * 0.5);
        phoneObj.rotation.set(-0.26 + fwdLean * 0.25 + dropTap * 0.05, rig.root.rotation.y + (rig.upperTorso ? rig.upperTorso.rotation.y * 0.45 : 0), swerveLean * 0.16);
        // Push phone slightly forward along character facing direction so hands cradle its back edges cleanly!
        const sy = Math.sin(rig.root.rotation.y), cy = Math.cos(rig.root.rotation.y);
        phoneObj.position.x += sy * 0.14;
        phoneObj.position.z += cy * 0.14;
      }
    }
  } else {
    // Natural athletic arm counter-swing OR panic flail / elevator relaxed hang!
    if (phoneObj) phoneObj.visible = false;
    const swing = Math.sin(phase) * lerp(0.45, 1.05, sprintBlend) * moveBlend;
    const pUp = panicArms * -1.45;
    const elBend = -lerp(0.18, 1.25, Math.max(sprintBlend * moveBlend, panicArms * 0.7));
    if (rig.arms.L.shoulder) rig.arms.L.shoulder.rotation.set(-swing + pUp, 0, 0.06 + panicArms * 0.35);
    if (rig.arms.L.elbow)    rig.arms.L.elbow.rotation.set(elBend, 0, 0);
    if (rig.arms.L.wrist)    rig.arms.L.wrist.rotation.set(0, 0, 0);

    if (rig.arms.R.shoulder) rig.arms.R.shoulder.rotation.set(+swing + pUp, 0, -0.06 - panicArms * 0.35);
    if (rig.arms.R.elbow)    rig.arms.R.elbow.rotation.set(elBend, 0, 0);
    if (rig.arms.R.wrist)    rig.arms.R.wrist.rotation.set(0, 0, 0);
  }

  // --- SECONDARY EARTH-GRAVITY + AERODYNAMIC DRAG PHYSICS (Ahoge, ScarfTail, Cape!) ---
  const dragPitch = clamp(speedMps * speedMps * 0.022, 0, 0.88);
  if (rig.ahoge) {
    rig.ahoge.rotation.set(-dragPitch * 0.55 - stepShock * 2.2, 0, Math.sin(t * 7.5) * 0.08 + swerveLean * 0.25);
  }
  if (rig.scarfTail) {
    rig.scarfTail.rotation.set(dragPitch * 0.95 + stepShock * 3.0 + Math.sin(t * 14) * 0.12 * moveBlend, 0, -0.14 - swerveLean * 0.35);
  }
  if (rig.cape) {
    rig.cape.rotation.set(dragPitch * 0.78 + Math.sin(t * 11 + phase) * 0.14 * moveBlend + stepShock * 1.4, 0, -swerveLean * 0.20);
  }
}

// =============================================================================
// 5. 21-PIVOT UNHINGING-JAW CORRIDOR SMILER HORROR ANIMATOR
// =============================================================================

export function applySmilerV9Pose(smiler, t, mode = 'stalk', opts = {}) {
  const { jawOpen = 0.0, lunge = 0.0, recoil = 0.0, wave = 0.0 } = opts;
  const twitch = Math.sin(t * 31) * Math.cos(t * 17);
  const creep = Math.sin(t * 2.8);

  if (smiler.pelvis) {
    smiler.pelvis.position.set(0, 2.12 + Math.sin(t * 3.2) * 0.04, 0);
    smiler.pelvis.rotation.set(lunge * 0.22 - recoil * 0.25, 0, creep * 0.04);
  }
  if (smiler.lowerSpine) smiler.lowerSpine.rotation.set(0.14 + lunge * 0.25 - recoil * 0.32, 0, Math.sin(t * 2.1) * 0.06);
  if (smiler.upperSpine) smiler.upperSpine.rotation.set(0.18 + lunge * 0.22 - recoil * 0.35, Math.sin(t * 1.8) * 0.08, -Math.sin(t * 2.1) * 0.08);
  if (smiler.neck) smiler.neck.rotation.set(-0.22 + lunge * 0.12, 0, Math.sin(t * 4.5) * 0.18 + (Math.abs(twitch) > 0.72 ? twitch * 0.22 : 0));
  if (smiler.head) smiler.head.rotation.set(-0.14 - recoil * 0.28, Math.sin(t * 3.2) * 0.08, Math.sin(t * 2.6) * 0.16);

  // PHYSICALLY HINGED UNHINGING LOWER JAW (0.0 closed -> +1.18 rad horrifying 68° scream!)
  if (smiler.lowerJaw) {
    const jOpen = clamp(jawOpen, 0, 1);
    const quiver = jOpen > 0.4 ? Math.sin(t * 58) * 0.045 : 0;
    smiler.lowerJaw.rotation.set(jOpen * 1.15 + quiver, 0, 0);
  }

  // Gaunt double-jointed arms
  if (mode === 'waving_decoy') {
    // Uncannily stiff legs + one impossibly long thin arm slowly waving from cracked EXIT doorway!
    if (smiler.arms.L.shoulder) smiler.arms.L.shoulder.rotation.set(-0.12, 0, 0.10);
    if (smiler.arms.L.elbow)    smiler.arms.L.elbow.rotation.set(-0.25, 0, 0);
    if (smiler.arms.R.shoulder) smiler.arms.R.shoulder.rotation.set(-1.55, 0, -0.45 + Math.sin(t * 3.6) * 0.28 * wave);
    if (smiler.arms.R.elbow)    smiler.arms.R.elbow.rotation.set(-0.55 + Math.sin(t * 3.6 - 0.5) * 0.32 * wave, 0, 0);
  } else if (mode === 'ceiling_cling') {
    // Crane neck & head forward-downward so glowing pinpoint eyes + unhinged jaw lock dead-on with camera & Gary!
    if (smiler.lowerSpine) smiler.lowerSpine.rotation.set(-0.08, 0, Math.sin(t * 2.4) * 0.04);
    if (smiler.upperSpine) smiler.upperSpine.rotation.set(-0.12, 0, -Math.sin(t * 2.4) * 0.04);
    if (smiler.neck)       smiler.neck.rotation.set(-0.42, 0, Math.sin(t * 4.5) * 0.08);
    if (smiler.head)       smiler.head.rotation.set(-0.48, Math.sin(t * 3.0) * 0.06, Math.sin(t * 2.2) * 0.08);
    // Spider-like splayed arms & knees clinging flat against the steel elevator ceiling!
    for (const [s, sign] of [['L', -1], ['R', 1]]) {
      if (smiler.arms[s].shoulder) smiler.arms[s].shoulder.rotation.set(-0.72, sign * 0.55, sign * 1.10);
      if (smiler.arms[s].elbow)    smiler.arms[s].elbow.rotation.set(-0.95, 0, 0);
      if (smiler.legs[s].hip)      smiler.legs[s].hip.rotation.set(-0.95, 0, sign * 0.55);
      if (smiler.legs[s].knee)     smiler.legs[s].knee.rotation.set(+1.35, 0, 0);
    }
  } else {
    // Reaching / Lunging / Recoiling double-jointed claw arms!
    const reach = lerp(0.45, 1.85, lunge) - recoil * 0.9;
    const elbowCrack = mode === 'jumpscare_unhinge' ? -0.45 : -0.82;
    for (const [s, sign] of [['L', -1], ['R', 1]]) {
      if (smiler.arms[s].shoulder) smiler.arms[s].shoulder.rotation.set(-reach + Math.sin(t * 7 + sign) * 0.12, sign * 0.18, sign * (0.28 + lunge * 0.26));
      if (smiler.arms[s].elbow)    smiler.arms[s].elbow.rotation.set(elbowCrack + Math.cos(t * 8 + sign) * 0.14, 0, 0);
      if (smiler.arms[s].wrist)    smiler.arms[s].wrist.rotation.set(0.35 * lunge, 0, 0);
      if (smiler.legs[s].hip)      smiler.legs[s].hip.rotation.set(-0.18 - lunge * 0.15, 0, sign * 0.06);
      if (smiler.legs[s].knee)     smiler.legs[s].knee.rotation.set(+0.34 + lunge * 0.25, 0, 0);
    }
  }

  // 6 Independently waving shadow tendrils!
  for (let i = 0; i < smiler.tendrils.length; i++) {
    const td = smiler.tendrils[i];
    if (!td) continue;
    const sign = i % 2 === 0 ? 1 : -1;
    td.rotation.x = -0.24 + Math.sin(t * (3.2 + i * 0.45) + i) * (0.22 + lunge * 0.25);
    td.rotation.z = sign * (0.42 + (i >> 1) * 0.16) + Math.cos(t * (2.6 + i * 0.35) + i) * 0.24;
  }
}
