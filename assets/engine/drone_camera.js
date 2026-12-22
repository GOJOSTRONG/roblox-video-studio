// ============================================================================
// Deterministic Cinematic Drone Camera Controller (60 FPS, 20-VM Safe)
// ============================================================================
// Pure closed-form function of timestamp `t` (zero mutable state!):
//   - Smooth Catmull-Rom spline waypoints supporting orbit, dive & follow
//   - True physical drone banking roll computed from instantaneous lateral
//     acceleration via symmetric finite differences
//   - Damped harmonic camera trauma shake strictly ONLY on heavy hits
// ============================================================================
import * as THREE from 'three';

const _pPrev = new THREE.Vector3();
const _pCurr = new THREE.Vector3();
const _pNext = new THREE.Vector3();
const _lookCurr = new THREE.Vector3();
const _vel = new THREE.Vector3();
const _acc = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function catmullRom1D(p0, p1, p2, p3, u) {
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (
    2.0 * p1 +
    (-p0 + p2) * u +
    (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * u2 +
    (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * u3
  );
}

/**
 * Evaluate a continuous C1/C2 Catmull-Rom trajectory over keyframe array:
 *   keys = [{ t, pos:[x,y,z], look:[x,y,z], fov:54, bankBias:0 }, ...]
 * Strictly sorted by `t`. Pure stateless function of `t`.
 */
function sampleDroneSpline(t, keys, outPos, outLook) {
  const n = keys.length;
  if (n === 0) {
    outPos.set(0, 4, 12);
    outLook.set(0, 2, 0);
    return { fov: 54, bankBias: 0 };
  }
  if (t <= keys[0].t) {
    outPos.set(keys[0].pos[0], keys[0].pos[1], keys[0].pos[2]);
    outLook.set(keys[0].look[0], keys[0].look[1], keys[0].look[2]);
    return { fov: keys[0].fov || 54, bankBias: keys[0].bankBias || 0 };
  }
  if (t >= keys[n - 1].t) {
    const last = keys[n - 1];
    outPos.set(last.pos[0], last.pos[1], last.pos[2]);
    outLook.set(last.look[0], last.look[1], last.look[2]);
    return { fov: last.fov || 54, bankBias: last.bankBias || 0 };
  }

  // Locate span [i1, i2]
  let i1 = 0;
  for (let i = 0; i < n - 1; i++) {
    if (t >= keys[i].t && t <= keys[i + 1].t) {
      i1 = i;
      break;
    }
  }
  const i0 = Math.max(0, i1 - 1);
  const i2 = Math.min(n - 1, i1 + 1);
  const i3 = Math.min(n - 1, i1 + 2);

  const k0 = keys[i0], k1 = keys[i1], k2 = keys[i2], k3 = keys[i3];
  const span = Math.max(1e-5, k2.t - k1.t);
  const u = clamp((t - k1.t) / span, 0, 1);

  outPos.set(
    catmullRom1D(k0.pos[0], k1.pos[0], k2.pos[0], k3.pos[0], u),
    catmullRom1D(k0.pos[1], k1.pos[1], k2.pos[1], k3.pos[1], u),
    catmullRom1D(k0.pos[2], k1.pos[2], k2.pos[2], k3.pos[2], u),
  );
  outLook.set(
    catmullRom1D(k0.look[0], k1.look[0], k2.look[0], k3.look[0], u),
    catmullRom1D(k0.look[1], k1.look[1], k2.look[1], k3.look[1], u),
    catmullRom1D(k0.look[2], k1.look[2], k2.look[2], k3.look[2], u),
  );
  const fov = catmullRom1D(k0.fov || 54, k1.fov || 54, k2.fov || 54, k3.fov || 54, u);
  const bankBias = catmullRom1D(k0.bankBias || 0, k1.bankBias || 0, k2.bankBias || 0, k3.bankBias || 0, u);
  return { fov, bankBias };
}

/**
 * Evaluate heavy-hit-only deterministic camera trauma shake.
 * Returns { dx, dy, dRoll, energy } strictly equal to 0.000 outside heavy hits!
 *
 * heavyHits = [{ t: 3.60, amp: 0.34, decay: 11.0, freq: 52.0 }, ...]
 */
export function evalHeavyHitShake(t, heavyHits = []) {
  let dx = 0;
  let dy = 0;
  let dRoll = 0;
  let energy = 0;

  for (let i = 0; i < heavyHits.length; i++) {
    const h = heavyHits[i];
    const rawDt = t - h.t;
    if (rawDt < -1e-4 || rawDt > 0.65) continue;
    const dt = Math.max(0, rawDt);
    const decay = h.decay !== undefined ? h.decay : 12.0;
    const freq = h.freq !== undefined ? h.freq : 56.0;
    const amp = h.amp !== undefined ? h.amp : 0.28;
    const env = Math.exp(-dt * decay);
    const seed = (i + 1) * 1.73205;
    dx += Math.sin(dt * freq + seed) * amp * env;
    dy += Math.cos(dt * freq * 1.29 + seed * 2.1) * amp * 0.85 * env;
    dRoll += Math.sin(dt * freq * 0.82 + seed * 0.7) * amp * 0.14 * env;
    energy += env * amp;
  }

  return { dx, dy, dRoll, energy };
}

/**
 * Evaluate and apply the complete cinematic drone camera state onto `camera`
 * at exact timestamp `t`.
 *
 * Supports:
 *   - Smooth spline flight (orbit, aerial dive, tight combat follow)
 *   - Optional `dynamicLookFn(t, baseLook)` to lock softly onto moving fighters
 *   - Physical banking roll proportional to lateral acceleration + velocity yaw sweep
 *   - Heavy-hit-only trauma shake (0.000 during smooth flight and light hits!)
 */
export function applyDroneCamera(camera, t, config) {
  const keys = config.keys || [];
  const heavyHits = config.heavyHits || [];
  const bankGain = config.bankGain !== undefined ? config.bankGain : 0.011;
  const maxBankRad = config.maxBankRad !== undefined ? config.maxBankRad : 0.24; // ~13.7 deg max cinematic drone roll
  const dtStep = 0.016; // symmetric finite difference window for smooth banking derivative

  // Sample spline position at t-h, t, t+h (clamped cleanly to trajectory ends)
  const tMin = keys.length ? keys[0].t : 0;
  const tMax = keys.length ? keys[keys.length - 1].t : 15;
  const tp = clamp(t - dtStep, tMin, tMax);
  const tn = clamp(t + dtStep, tMin, tMax);

  const meta = sampleDroneSpline(t, keys, _pCurr, _lookCurr);
  sampleDroneSpline(tp, keys, _pPrev, new THREE.Vector3());
  sampleDroneSpline(tn, keys, _pNext, new THREE.Vector3());

  if (typeof config.dynamicLookFn === 'function') {
    config.dynamicLookFn(t, _lookCurr);
  }

  // Forward / Right / Up camera basis before roll
  _fwd.subVectors(_lookCurr, _pCurr);
  if (_fwd.lengthSq() < 1e-6) _fwd.set(0, 0, -1);
  else _fwd.normalize();

  _right.crossVectors(_fwd, _worldUp);
  if (_right.lengthSq() < 1e-6) _right.set(1, 0, 0);
  else _right.normalize();
  _up.crossVectors(_right, _fwd).normalize();

  // Compute physical velocity & lateral acceleration for cinematic drone banking
  const span = Math.max(1e-4, tn - tp);
  _vel.subVectors(_pNext, _pPrev).divideScalar(span);
  const hAvg = span * 0.5;
  _acc.copy(_pNext).add(_pPrev).addScaledVector(_pCurr, -2.0).divideScalar(Math.max(1e-4, hAvg * hAvg));

  // Lateral speed + lateral centripetal acceleration produce realistic FPV/cinema banking!
  const latVel = _vel.dot(_right);
  const latAcc = _acc.dot(_right);
  const rawBank = -(latAcc * bankGain + latVel * (bankGain * 0.62)) + meta.bankBias;
  const bankRoll = Math.tanh(rawBank / Math.max(0.05, maxBankRad)) * maxBankRad;

  // Heavy-hit-only trauma shake (strictly 0.000 outside heavy hits!)
  const shake = evalHeavyHitShake(t, heavyHits);

  // Apply position + camera-local shake offsets
  camera.position.copy(_pCurr)
    .addScaledVector(_right, shake.dx)
    .addScaledVector(_up, shake.dy);

  camera.fov = meta.fov;
  camera.updateProjectionMatrix();

  // Orient toward look target, then apply banking roll + heavy-hit roll around local +Z
  camera.up.set(0, 1, 0);
  camera.lookAt(_lookCurr);
  camera.rotateZ(bankRoll + shake.dRoll);
  camera.updateMatrixWorld(true);

  return {
    pos: _pCurr.clone(),
    look: _lookCurr.clone(),
    fov: meta.fov,
    bankRollDeg: bankRoll * (180 / Math.PI),
    shakeEnergy: shake.energy,
  };
}
