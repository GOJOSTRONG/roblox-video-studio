// ============================================================================
// Continuous 60 FPS Part 3 Boss Fight Choreography Engine (Gary vs Goblin King)
// ============================================================================
// Reuses the authored `carry-my-bags-ep3-red-gate/blender/Fight keys.csv`
// (4-Dash Evasion + 4-Hit M1 Combo: Jab -> Cross -> Hook -> Heavy Right!)
// evaluated continuously at float 30Hz equivalent so EVERY frame at 60fps is
// silky-smooth with zero stepping, exact hold frames, and 4-frame B&W flashes!
// ============================================================================
import * as THREE from 'three';

const { sin, cos, PI, min, max, abs } = Math;
const UP = new THREE.Vector3(0, 1, 0);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const inQuad = (x) => { x = clamp(x); return x * x; };
const outCubic = (x) => { x = clamp(x); return 1 - (1 - x) ** 3; };

function setR15Arm(rig, side, [raise, inside, open, flex, curl, roll]) {
  const k = side === 'L' ? -1 : 1;
  const ua = side === 'L' ? rig.bones.upperArmL : rig.bones.upperArmR;
  const la = side === 'L' ? rig.bones.lowerArmL : rig.bones.lowerArmR;
  const ha = side === 'L' ? rig.bones.handL : rig.bones.handR;
  ua.rotation.set(-raise, -k * inside, k * open, 'YXZ');
  la.rotation.set(-flex, 0, 0);
  ha.rotation.set(curl, k * roll, k * 0.1 * sin(raise));
}

function plantR15(rig, cx, cz, yaw, floorY = 0.0, stride = 0.50) {
  const cy = cos(yaw), sy = sin(yaw);
  const fL = V(cx - stride * cy, floorY, cz + stride * sy);
  const fR = V(cx + stride * cy, floorY, cz - stride * sy);
  rig.groundPelvisToFeet(fL, fR, floorY);
  rig.solveLegIK('L', fL, { floorY, footYaw: yaw - 0.10 });
  rig.solveLegIK('R', fR, { floorY, footYaw: yaw + 0.10 });
}

export function createEp3FightFX(scene) {
  const root = new THREE.Group();
  root.name = 'Ep3FightFX_Root';
  root.visible = false;
  scene.add(root);

  const mCyan = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x22d3ee, emissiveIntensity: 3.8, roughness: 0.2, name: 'DashCyanMat' });
  mCyan.userData.shader = 'flat';
  const mGold = new THREE.MeshStandardMaterial({ color: 0xffe88c, emissive: 0xffc838, emissiveIntensity: 4.4, roughness: 0.2, name: 'QiGoldMat' });
  mGold.userData.shader = 'flat';

  const streaks = Array.from({ length: 8 }, (_, i) => {
    const o = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 6), i % 2 ? mCyan : mGold);
    o.name = `Ep3Streak_${i}`;
    root.add(o);
    return o;
  });
  const rings = [mCyan, mGold].map((m, i) => {
    const o = new THREE.Mesh(new THREE.TorusGeometry(1, 0.032, 8, 48), m);
    o.name = `Ep3Ring_${i}`;
    root.add(o);
    return o;
  });
  const coreBurst = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), mGold);
  coreBurst.name = 'Ep3CoreBurst';
  root.add(coreBurst);

  function thread(o, a, b, w) {
    const d = a.distanceTo(b);
    o.visible = d > 0.05;
    if (!o.visible) return;
    o.position.copy(a).lerp(b, 0.5);
    o.scale.set(w, d, w);
    o.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
  }

  return {
    root,
    reset() {
      root.visible = true;
      for (const c of root.children) c.visible = false;
    },
    rush(a, b, u) {
      for (let i = 0; i < streaks.length; i++) {
        const off = V(0.85 * cos(i * 2.1), 1.6 + 1.4 * sin(i * 1.9), 0.5 * sin(i * 3.1));
        const p0 = a.clone().add(off), p1 = b.clone().add(off);
        thread(streaks[i], p0.clone().lerp(p1, clamp(1.6 * u - 0.8 + (i % 3) * 0.06)), p0.lerp(p1, clamp(u * 1.9)), 0.028 + 0.008 * (i % 3));
      }
    },
    wave(p, u, scale = 2.8, ground = false) {
      if (u <= 0 || u >= 1) return;
      for (let i = 0; i < rings.length; i++) {
        const ui = clamp(u - i * 0.14);
        if (ui <= 0) continue;
        rings[i].visible = true;
        rings[i].position.copy(p);
        rings[i].rotation.set(ground ? PI * 0.5 : 0, 0, 0);
        rings[i].scale.setScalar(scale * (0.25 + 0.85 * outCubic(ui)));
      }
    },
    burst(p, u, scale = 1.6) {
      if (u <= 0 || u >= 1) return;
      coreBurst.visible = true;
      coreBurst.position.copy(p);
      coreBurst.scale.setScalar(scale * (0.6 + 1.5 * (1 - u)));
      coreBurst.rotation.set(u * 5.0, u * 7.0, u * 3.0);
    },
  };
}

/**
 * Evaluate the authored 4-Dash Evasion (`0.00..1.60s`) + 4-Hit M1 Combo (`1.60..3.37s`)
 * continuously in 60fps float seconds!
 */
export function applyDashAndM1Combo(localSec, { gary, boss, fx, setDualFace, gradePass, f }) {
  const GUARD_L = [0.55, 0.30, 0.12, 1.32, 0.10, -0.15];
  const GUARD_R = [0.48, 0.25, 0.14, 1.36, 0.10, 0.15];
  const PUNCH = [1.52, 0.05, 0.04, 0.12, 0.10, 0.10];

  fx.reset();
  let gx = 0.0, gz = 3.2, gy = 0.0;
  let twist = 0, lean = 0.18, bank = 0;
  let armL = GUARD_L, armR = GUARD_R;
  let bossRecoil = 0;

  if (localSec < 1.60) {
    // 4-Dash Evasion (each 0.40s: forward -> left -> right -> back!)
    const di = min(3, Math.floor(localSec / 0.40));
    const u = (localSec - di * 0.40) / 0.40;
    const easeU = u < 0.22 ? inQuad(u / 0.22) * 0.12 : (u < 0.62 ? 0.12 + 0.88 * outCubic((u - 0.22) / 0.40) : 1.0);
    const pts = [
      [V(0.0, 0, 5.2), V(0.0, 0, 2.2)],    // forward
      [V(0.0, 0, 2.2), V(-2.8, 0, 2.6)],   // left
      [V(-2.8, 0, 2.6), V(2.8, 0, 2.6)],   // right
      [V(2.8, 0, 2.6), V(0.0, 0, 3.1)],    // back to center line!
    ];
    const [a, b] = pts[di];
    gx = a.x + (b.x - a.x) * easeU;
    gz = a.z + (b.z - a.z) * easeU;
    bank = (di === 1 ? 0.34 : (di === 2 ? -0.34 : 0)) * sin(u * PI);
    lean = (di === 0 ? 0.38 : (di === 3 ? -0.22 : 0.22)) * sin(u * PI);
    fx.rush(a, b, u);
    setDualFace(gary, 'eyes_gary_gold_fierce', 'mouth_grit_teeth', 'fx_qi_gold_flare');
    setDualFace(boss, 'eyes_goblin_fierce', 'mouth_fang_snarl', 'fx_none');
  } else {
    // 4-Hit M1 Combo (1.60..3.37s: Left Jab, Right Cross, Left Hook, Heavy Right!)
    const mt = localSec - 1.60;
    const specs = [
      { dur: 0.433, side: 'L', hit: 0.233, tw: -0.46, pwr: 0.9 },
      { dur: 0.433, side: 'R', hit: 0.233, tw:  0.54, pwr: 1.05 },
      { dur: 0.433, side: 'L', hit: 0.233, tw: -0.64, pwr: 1.15 },
      { dur: 0.467, side: 'R', hit: 0.267, tw:  0.76, pwr: 1.45 },
    ];
    let acc = 0, cur = specs[3], idx = 3;
    for (let i = 0; i < specs.length; i++) {
      if (mt < acc + specs[i].dur) { cur = specs[i]; idx = i; break; }
      acc += specs[i].dur;
    }
    const lt = clamp(mt - acc, 0, cur.dur);
    const drive = lt < cur.hit ? outCubic(lt / cur.hit) : (1.0 - smooth((lt - cur.hit) / max(0.05, cur.dur - cur.hit)));
    twist = cur.tw * drive;
    lean = 0.24 * drive;
    gz = 2.6 - 0.55 * drive;
    gx = (cur.side === 'L' ? -0.35 : 0.35) * (1 - drive);
    if (cur.side === 'L') armL = GUARD_L.map((v, k) => v + (PUNCH[k] - v) * drive);
    else armR = GUARD_R.map((v, k) => v + (PUNCH[k] - v) * drive);

    const hitAge = lt - cur.hit;
    if (hitAge >= 0 && hitAge < 0.22) {
      const hu = hitAge / 0.22;
      const pt = V(0, 4.2 + 0.25 * idx, -1.6);
      fx.wave(pt, hu, 1.9 * cur.pwr, false);
      fx.burst(pt, hu, 1.15 * cur.pwr);
      bossRecoil = (1 - hu) * 0.28 * cur.pwr;
      if (idx === 3 && hitAge < 0.05) gradePass.uniforms.uImpactFlash.value = hitAge < 0.025 ? 1.0 : 2.0;
    }
    setDualFace(gary, drive > 0.55 ? 'eyes_gary_gold_fierce' : 'eyes_gary_gold_open', drive > 0.55 ? 'mouth_wide_shout' : 'mouth_grit_teeth', 'fx_qi_gold_flare');
    setDualFace(boss, bossRecoil > 0.05 ? 'eyes_goblin_strain' : 'eyes_goblin_shock', 'mouth_fang_roar', 'fx_none');
  }

  gary.resetPose();
  gary.root.position.set(gx, gy, gz);
  gary.root.rotation.set(0, PI, 0);
  gary.bones.upperTorso.rotation.set(lean, twist, bank, 'YXZ');
  gary.bones.head.rotation.set(0.08 * sin(localSec * 12) - 0.05 * lean, -0.55 * twist + 0.08 * cos(localSec * 8), 0.12 * bank);
  setR15Arm(gary, 'L', armL);
  setR15Arm(gary, 'R', armR);
  gary.applyHairSpring([
    { pitch: 0.36 + 0.3 * abs(lean), yaw: -0.4 * twist, roll: bank * 0.9 },
    { pitch: 0.52 + 0.4 * abs(lean), yaw: -0.5 * twist, roll: bank * 1.2 },
    { pitch: 0.68 + 0.4 * abs(lean), yaw: -0.6 * twist, roll: bank * 1.4 },
  ]);
  plantR15(gary, gx, gz, PI, gy, 0.56);

  boss.resetPose();
  boss.root.position.set(0, 0, -4.4 - bossRecoil * 2.2);
  boss.root.rotation.set(0, 0, 0);
  const swingWave = localSec < 1.60 ? sin(localSec * 7.8) : 0;
  boss.bones.upperTorso.rotation.set(-0.35 * bossRecoil + 0.14 * abs(swingWave), 0.22 * swingWave + 0.12 * sin(localSec * 14), 0.06 * sin(localSec * 9));
  boss.bones.head.rotation.set(0.16 * sin(localSec * 9.5) - 0.24 * bossRecoil, clamp(gx * 0.12, -0.45, 0.45) + 0.10 * cos(localSec * 6.5), 0.05 * sin(localSec * 11));
  boss.bones.upperArmR.rotation.set(-1.35 + 0.72 * swingWave - 0.55 * bossRecoil, 0.20 * swingWave, 0.28);
  boss.bones.upperArmL.rotation.set(-0.55 - 0.42 * swingWave + 0.35 * bossRecoil, 0, -0.28);
  boss.applyHairSpring([
    { pitch: 0.28 + 0.2 * abs(bossRecoil), yaw: -0.22 * swingWave, roll: 0.05 * sin(localSec * 12) },
    { pitch: 0.42 + 0.3 * abs(bossRecoil), yaw: -0.32 * swingWave, roll: 0.08 * sin(localSec * 12 - 0.5) },
    { pitch: 0.55 + 0.3 * abs(bossRecoil), yaw: -0.40 * swingWave, roll: 0.10 * sin(localSec * 12 - 1.0) },
  ]);
  plantR15(boss, 0, -4.4 - bossRecoil * 2.2, 0, 0.0, 0.65);
  void f;
}
