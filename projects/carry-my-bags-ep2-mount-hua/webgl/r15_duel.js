// ============================================================================
// True 60 FPS Continuous Articulated R15 Port of Authored 4-Move Counterattack
// ============================================================================
// Evaluates fight-score.mjs continuously at float 30Hz equivalent (`f30`),
// delivering silky 60fps animation across 118.80s..123.97s (310 smooth frames!)
// with armored Blade Sect enemy recoil expressions (`soldier_shock_recoil`) &
// Gary battle shout / gold grit acting (`gary_gold_battle_shout`, `gary_gold_grit`).
// ============================================================================
import * as THREE from 'three';
import { first, last, beat } from '../blender/fight-score.mjs';

const { sin, cos, PI, min, max, abs } = Math;
const TAU = 2 * PI;
const UP = new THREE.Vector3(0, 1, 0);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const phase = (a, b, x) => smooth((x - a) / (b - a));
const yawVec = (a, v) => v.clone().applyAxisAngle(UP, a);
const mixArr = (a, b, x) => a.map((v, i) => v + x * (b[i] - v));

const GUARD_ARM = [0.42, 0.32, 0.08, 1.32, 0.14, -0.20];
const DRAW_ARM  = [-0.48, 0.18, 0.30, 1.15, -0.24, 0.38];
const PUNCH_ARM = [1.44, 0.04, 0.04, 0.16, 0.10, 0.10];

export const DUEL_START_SEC = 118.8;
export const DUEL_END_SEC = 124.0;

export function createDuelFX(scene) {
  const root = new THREE.Group();
  root.name = 'DuelFX_Root';
  root.visible = false;
  scene.add(root);

  const mRose = new THREE.MeshStandardMaterial({
    color: 0xff5a82, emissive: 0xff5a82, emissiveIntensity: 3.4, roughness: 0.2, name: 'DuelRoseMat',
  });
  mRose.userData.shader = 'flat';
  const mGold = new THREE.MeshStandardMaterial({
    color: 0xffe89c, emissive: 0xffe07a, emissiveIntensity: 3.8, roughness: 0.2, name: 'DuelGoldMat',
  });
  mGold.userData.shader = 'flat';

  const coneGeo = new THREE.ConeGeometry(1, 1, 6);
  const ringGeo = new THREE.TorusGeometry(1, 0.024, 8, 48);
  const mk = (geo, mat, name) => { const o = new THREE.Mesh(geo, mat); o.name = name; root.add(o); return o; };

  const streaks = Array.from({ length: 9 }, (_, i) => mk(coneGeo, i % 3 ? mRose : mGold, `VelStreak_${i}`));
  const rings = [mRose, mGold].map((m, i) => mk(ringGeo, m, `ShockRing_${i}`));
  const traces = Array.from({ length: 10 }, (_, i) => mk(coneGeo, i % 2 ? mRose : mGold, `SlashTrail_${i}`));
  const sparkBurst = mk(new THREE.OctahedronGeometry(0.45, 0), mGold, 'ClashSparkCore');
  const history = [];
  const contactState = { origin: V() };

  function thread(o, a, b, w) {
    const d = a.distanceTo(b);
    o.visible = d > 0.04;
    if (!o.visible) return;
    o.position.copy(a).lerp(b, 0.5);
    o.scale.set(w, d, w);
    o.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
  }

  return {
    root,
    contactState,
    reset() {
      root.visible = true;
      for (const c of root.children) c.visible = false;
    },
    rush(a, b, u) {
      for (let i = 0; i < streaks.length; i++) {
        const off = V(0.95 * cos(i * 2.4), 1.9 + 1.45 * sin(i * 2.4), 0.65 * sin(17 * i));
        const p0 = a.clone().add(off);
        const p1 = b.clone().add(off);
        thread(streaks[i], p0.clone().lerp(p1, clamp(1.5 * u - 0.85 + (i % 3) * 0.07)), p0.lerp(p1, clamp(u * 1.8 - (i % 3) * 0.08)), 0.022 + 0.008 * (i % 3));
      }
    },
    wave(p, dt, ground, camQuat) {
      for (let i = 0; i < rings.length; i++) {
        const u = (dt - i) / (ground ? 11 : 6);
        if (u < 0 || u > 1) continue;
        const o = rings[i];
        o.visible = true;
        o.position.copy(p);
        if (ground) {
          o.rotation.set(PI * 0.5, 0, 0);
          o.position.y = 0.09;
        } else {
          o.quaternion.copy(camQuat);
        }
        o.scale.setScalar((ground ? 4.9 : 1.50) * (0.20 + 0.80 * (1 - (1 - u) ** 2)));
      }
    },
    spark(p, dt, power) {
      if (dt < 0 || dt > 5) return;
      const u = 1 - dt / 5;
      sparkBurst.visible = true;
      sparkBurst.position.copy(p);
      sparkBurst.scale.setScalar(power * (0.65 + 1.35 * u));
      sparkBurst.rotation.set(dt * 1.4, dt * 2.1, dt * 0.9);
    },
    trail(a, b, enabled) {
      if (!enabled) { history.length = 0; return; }
      history.unshift([a.clone(), b.clone()]);
      if (history.length > 8) history.length = 8;
      for (let i = 1; i < min(history.length, 6); i++) {
        thread(traces[2 * i - 2], history[i - 1][0], history[i][0], 0.082 * (6 - i) / 5);
        thread(traces[2 * i - 1], history[i - 1][1], history[i][1], 0.048 * (6 - i) / 5);
      }
    },
  };
}

function setR15Arm(rig, side, [raise, inside, open, flex, curl, roll]) {
  const k = side === 'L' ? -1 : 1;
  const ua = side === 'L' ? rig.bones.upperArmL : rig.bones.upperArmR;
  const la = side === 'L' ? rig.bones.lowerArmL : rig.bones.lowerArmR;
  const ha = side === 'L' ? rig.bones.handL : rig.bones.handR;
  ua.rotation.set(-raise, -k * inside, k * open, 'YXZ');
  la.rotation.set(-flex, 0, 0);
  ha.rotation.set(curl, k * roll, k * 0.12 * sin(raise));
}

function tuckR15Leg(rig, side, lift, bend, tilt = 0) {
  const k = side === 'L' ? -1 : 1;
  const ul = side === 'L' ? rig.bones.upperLegL : rig.bones.upperLegR;
  const ll = side === 'L' ? rig.bones.lowerLegL : rig.bones.lowerLegR;
  const ft = side === 'L' ? rig.bones.footL : rig.bones.footR;
  ul.rotation.set(-lift, k * 0.12, k * 0.14);
  ll.rotation.set(bend, 0, 0);
  ft.rotation.set(tilt, 0, k * 0.04);
}

function plantR15Stance(rig, cx, cz, heading) {
  const fL = yawVec(heading, V(-0.62, 0, 0.22)).add(V(cx, 0, cz));
  const fR = yawVec(heading, V(0.62, 0, -0.22)).add(V(cx, 0, cz));
  rig.groundPelvisToFeet(fL, fR, 0.0);
  rig.solveLegIK('L', fL, { floorY: 0.0, footYaw: heading - 0.12 });
  rig.solveLegIK('R', fR, { floorY: 0.0, footYaw: heading + 0.12 });
}

function poseR15Body(rig, pelvisPos, heading, hip, twist, lean, bank, load, reach, hairLag) {
  rig.resetPose();
  rig.root.position.set(pelvisPos.x, 0, pelvisPos.z);
  rig.root.rotation.set(0, heading + hip, 0);
  rig.bones.lowerTorso.position.set(0, pelvisPos.y, 0);
  rig.bones.upperTorso.rotation.set(lean, twist, bank, 'YXZ');
  rig.bones.head.rotation.set(-0.62 * lean - 0.05, -0.68 * (hip + twist), -0.42 * bank);
  setR15Arm(rig, 'L', mixArr(GUARD_ARM, [0.80, 0.48, 0.18, 1.28, -0.34, 0.44], load));
  setR15Arm(rig, 'R', mixArr(mixArr(GUARD_ARM, DRAW_ARM, load), PUNCH_ARM, reach));
  rig.applyHairSpring([
    { pitch: hairLag.pitch * 0.55, yaw: hairLag.yaw * 0.55, roll: bank * 0.7 },
    { pitch: hairLag.pitch * 0.85, yaw: hairLag.yaw * 0.85, roll: bank * 1.1 },
    { pitch: hairLag.pitch * 1.15, yaw: hairLag.yaw * 1.15, roll: bank * 1.4 },
  ]);
}

export function applyR15Duel60(tSec, { gary, enemy, fx, camera, gradePass, setFace }) {
  if (tSec < DUEL_START_SEC || tSec >= DUEL_END_SEC) {
    fx.root.visible = false;
    return false;
  }
  // Smooth continuous float 30Hz equivalent -> silky 60fps interpolation with ZERO 30Hz stepping!
  const f30 = clamp(first + (tSec - DUEL_START_SEC) * 30.0, first, last);
  fx.reset();
  const B = beat(f30);
  const { index: i, time: t, mix: m } = B;

  gary.root.visible = true;
  enemy.root.visible = true;
  if (gary.weapons.R) gary.weapons.R.visible = true;
  if (enemy.weapons.R) enemy.weapons.R.visible = true;

  // Expressive combat face acting (shouts on heavy impacts, recoil horror on armored soldier!)
  const isGaryShout = (i === 0 && t > 34 && t < 44) || (i === 1 && t > 10 && t < 17) || (i === 3 && ((t > 8 && t < 15) || (t > 33 && t < 48)));
  const isEnemyHit = (i === 0 && t > 36) || (i === 1 && t > 12) || (i === 2 && t > 15) || (i === 3 && t > 9);
  setFace(gary, isGaryShout ? 'gary_gold_battle_shout' : 'gary_gold_grit');
  setFace(enemy, isEnemyHit ? 'soldier_shock_recoil' : 'soldier_fierce');

  enemy.resetPose();
  enemy.root.position.set(0, 0, 3.0);
  enemy.root.rotation.set(0, i === 0 ? PI : 0, 0);
  setR15Arm(enemy, 'R', [0.82, 0.25, 0.12, 0.85, 0.1, 0]);
  setR15Arm(enemy, 'L', [0.55, 0.22, 0.15, 0.95, 0, 0]);

  function setCam(eye, target, fov, roll = 0) {
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.rotateZ(roll);
    camera.fov = fov;
  }

  function triggerContact(key, p, power = 1, floor = false) {
    const dt = B.at - key;
    if (dt >= 0 && dt < 0.7) fx.contactState.origin.copy(p);
    if (dt < 0 || dt > 10) return;
    fx.wave(fx.contactState.origin, dt, floor, camera.quaternion);
    fx.spark(fx.contactState.origin, dt, power);
    // Crisp 60fps manga impact flash (2 frames = 33ms) on heavy blows!
    if (dt < 1.0 && power >= 1.05) gradePass.uniforms.uImpactFlash.value = dt < 0.5 ? 1.0 : 2.0;
    const jolt = dt < 1.5 ? 0 : sin((dt - 1) * 2.1) * Math.exp(-0.44 * (dt - 2)) * power;
    camera.translateY(0.14 * jolt);
    camera.rotateZ(0.018 * jolt);
  }

  const tipWorld = () => {
    gary.root.updateMatrixWorld(true);
    return gary.weapons.R
      ? gary.weapons.R.localToWorld(V(0, 0.04, 3.95))
      : gary.bones.handR.getWorldPosition(V()).add(V(0, 1.5, 1.5));
  };
  const midWorld = () => {
    gary.root.updateMatrixWorld(true);
    return gary.weapons.R
      ? gary.weapons.R.localToWorld(V(0, 0.02, 2.25))
      : gary.bones.handR.getWorldPosition(V()).add(V(0, 0.8, 0.8));
  };

  if (i === 0) {
    const turn = m([0, 0, 0, 0, 0, 0, 0.43, 1, 1, 1, 1, 1, 1, 1]) * PI;
    const sweep = m([0, 0.08, 0.41, 0.64, 0.64, 0.81, 0.87, 0.44, 0, 0.32, 0.88, 0.88, 1, 0.53], 1.3);
    const twist = m([0, 0.26, 0.12, -0.22, -0.22, -0.43, -0.5, -0.1, 0.56, 0.16, -0.59, -0.59, -0.77, 0], 0.68);
    const hip = m([0, 0.12, 0.04, -0.11, -0.11, -0.2, 0.11, 0.04, 0.28, -0.03, -0.3, -0.3, -0.31, 0]);
    const dy = m([1.96, 1.70, 1.78, 1.96, 1.96, 1.78, 2.38, 1.82, 1.70, 1.86, 1.94, 1.94, 1.88, 1.98]);
    const orbit = V(-3.45 * sin(turn), dy, 3.0 - 3.45 * cos(turn));

    poseR15Body(gary, orbit, turn, hip, twist, 0.18 + 0.12 * sin(turn), -0.24 * sin(turn), 1 - sweep, 0.78 * sweep,
      { pitch: 0.28 + 0.45 * sin(turn), yaw: -0.55 * twist });
    if (t <= 17 || t >= 28) plantR15Stance(gary, 0, t <= 17 ? -0.45 : 6.45, t <= 17 ? 0 : PI);
    else { tuckR15Leg(gary, 'L', 1.32, 1.18, 0.14); tuckR15Leg(gary, 'R', -0.40, 1.15, 0.18); }

    const bind = V(0.41, 4.05, 1.17);
    const back = V(0.08, 3.05, 3.51);
    const u = phase(8, 11, t);
    const throwBack = phase(39, 51, t);
    enemy.bones.upperArmR.rotation.set(-2.28 + 1.25 * u + 0.58 * phase(13, 20, t), 0, 0.16 + 0.68 * phase(13, 20, t));
    enemy.root.position.set(0, 1.68 * sin(throwBack * PI), 3.0 - throwBack * 3.6);
    enemy.bones.upperTorso.rotation.x = 0.16 * u - 0.34 * phase(13, 27, t) + 0.78 * throwBack;
    enemy.bones.head.rotation.y = 0.62 * phase(20, 35, t);
    if (throwBack <= 0.01) plantR15Stance(enemy, 0, 3.0, PI);

    const cam = phase(13, 33, t);
    setCam(V(11.3 - 0.45 * cam, 4.76 + 8.6 * sin(cam * PI), 4.76 - 3.72 * cam), V(0, 2.95, 1.61 + 2.84 * cam), 62, 0.055 * sin(cam * PI));
    triggerContact(11, bind, 0.80);
    triggerContact(37, back, 0.96);
    fx.trail(tipWorld(), midWorld(), true);
  } else if (i === 1) {
    const a = m([0, -0.58, 0.74, 3.71, 6.28, 6.28, 6.68, TAU]);
    const coil = m([0, 0.51, -0.21, -0.57, -0.21, -0.21, 0.32, 0], 0.65);
    const lean = m([0.16, 0.32, 0.06, -0.15, -0.44, -0.44, -0.28, 0.16], 0.61);
    const load = m([0, 1, 0.89, 0.4, 0.14, 0.14, 0.6, 0], 1.4);
    const heading = PI + a;
    const anchor = V(0.62, 0, 5.54);
    const pelvisY = m([1.96, 1.72, 1.82, 1.98, 2.04, 2.04, 1.88, 1.96]);
    const pos = anchor.clone().add(yawVec(heading, V(0.60, pelvisY, -0.20)));

    poseR15Body(gary, pos, heading, 0, coil, lean, 0.28 * sin(a * 0.4), load, 0.14,
      { pitch: 0.42, yaw: -0.95 * sin(a * 0.5) });
    gary.groundPelvisToFeet(anchor, null, 0.0);
    gary.solveLegIK('L', anchor, { floorY: 0.0, footYaw: heading - 0.10 });
    const raise = m([1.22, 1.68, 1.76, 1.92, 1.90, 1.90, 1.64, 1.28], 0.35);
    const fold = m([0.65, 1.28, 1.75, 1.44, 0.08, 0.08, 1.38, 0.76], 0.58);
    tuckR15Leg(gary, 'R', raise, fold, m([0, -0.1, 0.18, 0.32, 0.28, 0.28, 0.10, 0]));
    if (t < 0.6 || t > 21.4) gary.solveLegIK('R', V(-0.62, 0, 5.98), { floorY: 0.0, footYaw: PI + 0.10 });

    enemy.root.position.set(0, 0, 3.33 - 0.55 * phase(15, 22, t));
    enemy.bones.upperTorso.rotation.x = -0.38 * phase(15, 19, t);
    enemy.bones.head.rotation.z = -0.26 * phase(15, 21, t);
    plantR15Stance(enemy, 0, enemy.root.position.z, 0);

    gary.root.updateMatrixWorld(true);
    const heel = gary.bones.footR.getWorldPosition(V());
    setCam(V(11.1, 2.45 + 1.2 * phase(0, 14, t), 6.25), V(0, 2.75, 4.82), 64, -0.055);
    triggerContact(13, heel, 1.08);
    fx.trail(heel, gary.bones.lowerLegR.getWorldPosition(V()), t >= 5 && t < 19);
  } else if (i === 2) {
    const behind = t >= 10;
    const z = m([5.76, 5.76, 5.17, 4.39, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08]);
    const hip = m([0, 0.16, -0.06, -0.19, 0.21, 0.34, -0.12, -0.27, -0.27, 0]);
    const twist = m([0, 0.23, 0.17, -0.1, 0.22, 0.44, -0.04, -0.56, -0.56, 0], 0.65);
    const reach = m([0, 0, 0.33, 0.42, 0.02, 0, 0.27, 1, 1, 0], 1.3);
    const dy = m([1.96, 1.68, 2.02, 2.22, 1.78, 1.68, 1.82, 1.94, 1.94, 1.98]);

    poseR15Body(gary, V(0, dy, z), behind ? 0 : PI, hip, twist, 0.18 + 0.16 * reach, -0.16 * reach, 1 - reach, reach,
      { pitch: 0.72 * (1 - abs(t - 8) / 10), yaw: -0.45 * twist });
    if (t <= 3 || behind) plantR15Stance(gary, 0, z, behind ? 0 : PI);
    else { tuckR15Leg(gary, 'L', 1.42, 1.48); tuckR15Leg(gary, 'R', -0.78, 0.86); }
    gary.root.visible = !(t >= 7 && !behind);

    enemy.root.position.set(0, 0, 2.81 + 0.60 * phase(3, 10, t) + 0.34 * phase(18, 23, t));
    enemy.bones.head.rotation.y = -0.74 * phase(8, 16, t);
    enemy.bones.upperTorso.rotation.x = -0.36 + 0.36 * phase(0, 10, t) + 0.34 * phase(18, 23, t);
    plantR15Stance(enemy, 0, enemy.root.position.z, 0);

    fx.rush(V(0, 0, 5.76), V(0, 0, 0.08), clamp((t - 3) / 11));
    setCam(V(10.8, 4.43, 4.67 - 3.4 * phase(3, 16, t)), V(0, 2.95, 4.29 - 2.91 * phase(4, 15, t)), 62, 0.04);
    gary.root.updateMatrixWorld(true);
    triggerContact(16, gary.bones.handR.getWorldPosition(V()), 0.88);
  } else {
    const height = m([1.96, 1.54, 1.72, 2.02, 2.02, 1.58, 4.85, 8.65, 9.40, 8.95, 8.52, 8.52, 3.50, 3.50, 1.62, 1.52, 1.94]);
    const z = m([0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.62, 1.64, 2.03, 2.23, 2.53, 2.53, 3.45, 3.45, 4.14, 4.14, 4.14]);
    const turn = m([0, 0.25, -0.03, -0.21, -0.21, 0.19, 0.07, -0.28, 0.26, 0.08, -0.32, -0.32, -0.21, -0.21, -0.08, 0.06, 0]);
    const twist = m([0, 0.51, 0.35, -0.57, -0.57, -0.44, -0.07, 0.35, 0.66, 0.14, -0.63, -0.63, -0.49, -0.49, -0.18, 0.13, 0], 0.69);
    const lean = m([0.18, 0.48, 0.26, -0.20, -0.20, 0.52, 0.40, 0.07, -0.28, 0.12, 0.58, 0.58, 0.86, 0.86, 0.52, 0.72, 0.18], 0.65);
    const lift = m([0.32, -0.46, 0.25, 1.69, 1.69, 2.21, 1.22, 2.36, 2.86, 2.66, 1.08, 1.08, 0.22, 0.22, 0.23, 0.11, 0.38], 1.25);
    const flex = m([1.48, 1.26, 0.54, 0.14, 0.14, 0.45, 1.32, 0.68, 0.32, 0.15, 0.21, 0.21, 0.15, 0.15, 0.72, 0.92, 1.48], 1.26);
    const load = m([0, 1, 0.61, 0.1, 0.1, 0.23, 0.8, 0.39, 0.22, 0.38, 0.87, 0.87, 0.94, 0.94, 1, 0.75, 0], 1.21);

    const airLift = clamp((height - 2.2) / 6.0);
    poseR15Body(gary, V(0, height, z), 0, turn, twist, lean, 0.24 * twist, load, 0,
      { pitch: 0.35 + 0.65 * airLift, yaw: -0.5 * twist });
    setR15Arm(gary, 'R', [lift, 0.24, 0.12 + 0.20 * load, flex, 0.14 * lift - 0.25, 0.48 * twist]);

    if (t <= 16 || t >= 51) plantR15Stance(gary, 0, z, 0);
    else if (t < 18 || t >= 49) {
      const lft = t < 18 ? 0.14 : (t < 50 ? 0.28 : 0.12);
      gary.solveLegIK('L', V(-0.62, lft, z + 0.28), { floorY: 0.0, footYaw: -0.14 });
      gary.solveLegIK('R', V(0.62, lft, z - 0.32), { floorY: 0.0, footYaw: 0.14 });
    } else {
      const fold = sin(PI * (t - 16) / 35);
      tuckR15Leg(gary, 'L', 0.52 + 1.05 * fold, 1.12 + 0.55 * fold, 0.04 + 0.18 * fold);
      tuckR15Leg(gary, 'R', 0.40 - 0.86 * fold, 0.84 + 0.64 * fold, 0.24 * fold);
    }

    const rise = phase(12, 29, t);
    const fall = clamp((t - 38) / 6) ** 2;
    const land = phase(47, 57, t);
    enemy.root.position.set(0, max(0, 5.45 * rise - 4.85 * fall + 0.36 * sin(PI * land)), 3.74 + 0.34 * rise + 1.54 * fall + 1.03 * land);
    enemy.root.rotation.set(1.42 * rise + 0.12 * fall, 0, 0);
    enemy.bones.upperTorso.rotation.x = 0.32 * (1 - phase(0, 10, t));
    tuckR15Leg(enemy, 'R', 0.62 * rise * (1 - fall), 0.72 * rise, 0);
    tuckR15Leg(enemy, 'L', -0.28 * rise * (1 - fall), 0.55 * rise, 0);

    const hitPt = enemy.root.position.clone().add(V(0, 2.6, 0));
    const yCam = phase(15, 30, t) - phase(38, 46, t);
    const pan = phase(16, 45, t);
    const wide = phase(12, 28, t);
    setCam(V(11.7 + 3.8 * wide, 3.1 + 6.6 * yCam + 6.1 * pan, 4.76 + 6.0 * wide), V(0, 2.8 + 4.9 * yCam, 1.42 + 2.5 * wide + 2.26 * pan), 65, 0.055 * sin(PI * pan));
    triggerContact(10, hitPt, 0.92);
    triggerContact(36, hitPt, 0.96);
    triggerContact(44, V(0, 0.12, 7.25), 1.38, true);
    if (t >= 16 && t <= 26) fx.rush(V(0, 0, 0), V(0, 7.2, 1.8), (t - 16) / 10);
    fx.trail(tipWorld(), midWorld(), true);
  }
  return true;
}
