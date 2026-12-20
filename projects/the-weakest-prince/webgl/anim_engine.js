// Smooth 30 FPS Deterministic Spline & Action Motion Engine
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * clamp(t);
export const deg = (d) => (d * Math.PI) / 180;

export const EASINGS = {
  linear: (t) => clamp(t),
  smoothstep: (t) => { t = clamp(t); return t * t * (3 - 2 * t); },
  smootherstep: (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); },
  easeInOutSine: (t) => -(Math.cos(Math.PI * clamp(t)) - 1) / 2,
  easeOutCubic: (t) => 1 - Math.pow(1 - clamp(t), 3),
  easeInCubic: (t) => Math.pow(clamp(t), 3),
  easeOutQuart: (t) => 1 - Math.pow(1 - clamp(t), 4),
  easeInOutCubic: (t) => {
    t = clamp(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  },
  easeOutBack: (t) => {
    t = clamp(t);
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

export function ease(name, t) {
  return (EASINGS[name] || EASINGS.easeInOutSine)(t);
}

function catmullRom1D(p0, p1, p2, p3, u) {
  const u2 = u * u, u3 = u2 * u;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * u +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * u3
  );
}

export function evalVec3(keys, t, useSpline = false) {
  if (!keys || !keys.length) return [0, 0, 0];
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2], keys[0][3]];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return [last[1], last[2], last[3]];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const uRaw = (t - a[0]) / Math.max(1e-5, b[0] - a[0]);
      if (useSpline && keys.length >= 3) {
        const p0 = keys[Math.max(0, i - 1)];
        const p3 = keys[Math.min(keys.length - 1, i + 2)];
        const u = EASINGS.easeInOutSine(uRaw);
        return [
          catmullRom1D(p0[1], a[1], b[1], p3[1], u),
          catmullRom1D(p0[2], a[2], b[2], p3[2], u),
          catmullRom1D(p0[3], a[3], b[3], p3[3], u),
        ];
      }
      const u = ease(b[4] || a[4] || 'easeInOutSine', uRaw);
      return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u];
    }
  }
  return [last[1], last[2], last[3]];
}

export function breathe(t, period = 2.6, amp = 0.03, phase = 0) {
  return Math.sin((t * Math.PI * 2) / period + phase) * amp;
}

export function isBlinking(t, period = 3.9, dur = 0.12, offset = 0.6) {
  const m = ((t + offset) % period + period) % period;
  return m < dur;
}

export function dissolvePulse(t, cutTime, halfDur = 0.28) {
  const d = Math.abs(t - cutTime);
  if (d >= halfDur) return 0;
  return EASINGS.smootherstep(1 - d / halfDur);
}

export function hash01(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
