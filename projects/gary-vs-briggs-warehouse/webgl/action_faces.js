/**
 * Zero-Oval 60 FPS Sakuga Combat Face Engine — Episode 10 (Gary vs Briggs)
 * =========================================================================
 * Strictly ZERO oval/ellipse mouth shapes across every martial-arts expression!
 * Supports:
 *   focus_glare, grit_teeth, battle_scream, smirk_cocky,
 *   impact_flinch (> < wince), shock_wide, dust_squint, briggs_emerald_eyes
 */

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
};

const INK = '#12101a';
const WHITE = '#fdfdff';
const MOUTH_DK = '#36131f';
const TONGUE = '#e65266';
const SWEAT = '#7ae0ff';

const STYLES = {
  gary:   { skin: '#f4d0ae', irisTop: '#144692', irisMid: '#2a90f2', irisBot: '#7ce2ff', blush: 'rgba(246,126,136,0.22)' },
  briggs: { skin: '#efc7a4', irisTop: '#4e1892', irisMid: '#9e4cf0', irisBot: '#df9eff', blush: 'rgba(240,120,132,0.18)' },
};

const EXPR = {
  focus_glare:         { eyeR: 48, pin: 0.0, sharp: 0.95, lidTilt: 16, wince: 0.0, squint: 0.0, emerald: 0.0, browY: 170, browSlope: +0.92, sweat: 0.25, mouthCurve: -0.22, mouthOpen: 0.00, mouthW: 48, grit: 0.0, asym: 0.35 },
  grit_teeth:          { eyeR: 47, pin: 0.0, sharp: 1.00, lidTilt: 19, wince: 0.0, squint: 0.0, emerald: 0.0, browY: 166, browSlope: +1.10, sweat: 0.55, mouthCurve: -0.45, mouthOpen: 0.42, mouthW: 66, grit: 1.0, asym: 0.00 },
  battle_scream:       { eyeR: 52, pin: 0.35,sharp: 0.85, lidTilt: 14, wince: 0.0, squint: 0.0, emerald: 0.0, browY: 158, browSlope: +1.18, sweat: 0.65, mouthCurve: -0.95, mouthOpen: 0.98, mouthW: 76, grit: 0.0, asym: 0.00 },
  smirk_cocky:         { eyeR: 46, pin: 0.0, sharp: 0.95, lidTilt: 15, wince: 0.0, squint: 0.0, emerald: 0.0, browY: 174, browSlope: +0.62, sweat: 0.00, mouthCurve: +0.64, mouthOpen: 0.00, mouthW: 56, grit: 0.0, asym: 1.00 },
  impact_flinch:       { eyeR: 46, pin: 0.0, sharp: 0.90, lidTilt: 14, wince: 1.0, squint: 0.0, emerald: 0.0, browY: 166, browSlope: +0.98, sweat: 0.85, mouthCurve: -0.58, mouthOpen: 0.46, mouthW: 70, grit: 1.0, asym: 0.00 },
  shock_wide:          { eyeR: 60, pin: 0.98,sharp: 0.00, lidTilt:  0, wince: 0.0, squint: 0.0, emerald: 0.0, browY: 154, browSlope: -0.70, sweat: 0.95, mouthCurve: -0.88, mouthOpen: 0.84, mouthW: 68, grit: 0.0, asym: 0.00 },
  dust_squint:         { eyeR: 44, pin: 0.0, sharp: 0.85, lidTilt: 16, wince: 0.0, squint: 1.0, emerald: 0.0, browY: 170, browSlope: +0.75, sweat: 0.92, mouthCurve: -0.50, mouthOpen: 0.34, mouthW: 58, grit: 0.85,asym: 0.00 },
  briggs_emerald_eyes: { eyeR: 50, pin: 0.15,sharp: 1.00, lidTilt: 17, wince: 0.0, squint: 0.0, emerald: 1.0, browY: 168, browSlope: +0.86, sweat: 0.00, mouthCurve: +0.82, mouthOpen: 0.56, mouthW: 74, grit: 0.0, asym: 0.85 },
};

function blendExpr(aName, bName, u) {
  const a = EXPR[aName] || EXPR.focus_glare;
  const b = EXPR[bName] || a;
  const e = smoothstep(0, 1, u);
  const out = {};
  for (const k of Object.keys(a)) out[k] = lerp(a[k], b[k], e);
  return out;
}

function drawSweatDrop(ctx, x, y, sc, alpha) {
  if (alpha < 0.05) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.bezierCurveTo(16, -2, 18, 16, 0, 20);
  ctx.bezierCurveTo(-18, 16, -16, -2, 0, -26);
  ctx.closePath();
  ctx.fillStyle = SWEAT;
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,38,68,0.6)';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(-4, 4, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawActionFace(ctx, charKey, exprA, exprB, blendU, t, opts = {}) {
  const st = STYLES[charKey] || STYLES.gary;
  const { lookX = 0, lookY = 0, phaseOffset = 0, crimsonTint = 0, violetTint = 0, scuffAmt = 0 } = opts;
  const P = blendExpr(exprA, exprB, blendU);

  // Base skin fill + dramatic anime shadow gradient
  ctx.fillStyle = st.skin;
  ctx.fillRect(0, 0, 512, 512);
  const g = ctx.createRadialGradient(256, 250, 32, 256, 256, 285);
  g.addColorStop(0, 'rgba(255,248,236,0.16)');
  g.addColorStop(1, 'rgba(92,52,36,0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Clean anime battle scuff marks (stylized hash marks — zero blood, 100% green-icon YPP safe!)
  if (scuffAmt > 0.05) {
    ctx.save();
    ctx.globalAlpha = clamp(scuffAmt, 0, 1) * 0.55;
    ctx.strokeStyle = '#6c4938';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    for (const [bx, by, len] of [[116, 304, 24], [124, 314, 18], [372, 294, 22], [380, 306, 16]]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + len * 0.8, by - len * 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Dramatic brow-shadow wash for Briggs' terrifying Neon Emerald Eye flare (1:02!)
  if (P.emerald > 0.35) {
    const sg = ctx.createLinearGradient(0, 110, 0, 340);
    sg.addColorStop(0.0, `rgba(10,18,22,${0.76 * P.emerald})`);
    sg.addColorStop(0.65, `rgba(10,22,26,${0.48 * P.emerald})`);
    sg.addColorStop(1.0, 'rgba(10,18,22,0.0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Dramatic scene lighting bounce on face (Act 4 Crimson Laser — dramatic shadow + crisp red band!)
  if (crimsonTint > 0.02) {
    ctx.fillStyle = `rgba(12,10,18,${0.58 * crimsonTint})`;
    ctx.fillRect(0, 0, 512, 512);
    const cg = ctx.createLinearGradient(0, 220, 0, 355);
    cg.addColorStop(0.0, 'rgba(255,20,52,0.0)');
    cg.addColorStop(0.45, `rgba(255,34,68,${0.46 * crimsonTint})`);
    cg.addColorStop(1.0, 'rgba(160,10,32,0.0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, 512, 512);
  }
  if (violetTint > 0.02) {
    const vg = ctx.createRadialGradient(256, 270, 20, 256, 270, 260);
    vg.addColorStop(0, `rgba(210,72,255,${0.36 * violetTint})`);
    vg.addColorStop(1, `rgba(98,18,160,${0.12 * violetTint})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Subtle natural blink (only when not screaming / shocked / wincing)
  let blinkAmt = 0;
  if (P.wince < 0.3 && P.squint < 0.3 && P.pin < 0.4 && P.emerald < 0.3) {
    const cyc = (t + phaseOffset) % 3.6;
    if (cyc < 0.12) blinkAmt = Math.sin((cyc / 0.12) * Math.PI);
  }

  const eyeY = 248;
  const eyeXs = [170, 342];
  const tremX = P.pin > 0.5 ? Math.sin(t * 52 + phaseOffset) * 3.5 * P.pin : 0;
  const tremY = P.pin > 0.5 ? Math.cos(t * 44 + phaseOffset) * 2.5 * P.pin : 0;
  const dx = lookX * 16 + tremX;
  const dy = lookY * 11 + tremY;

  // ==================== EYES ====================
  if (P.wince > 0.55) {
    // Crisp anime impact wince (> <)
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Left eye '>'
    ctx.beginPath();
    ctx.moveTo(126, eyeY - 30);
    ctx.lineTo(208, eyeY);
    ctx.lineTo(126, eyeY + 30);
    ctx.stroke();
    // Right eye '<'
    ctx.beginPath();
    ctx.moveTo(386, eyeY - 30);
    ctx.lineTo(304, eyeY);
    ctx.lineTo(386, eyeY + 30);
    ctx.stroke();
    ctx.restore();
  } else if (P.squint > 0.55) {
    // Tightly screwed-shut grit/sand squint + watering lashes (0:42-0:43!)
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    for (let idx = 0; idx < 2; idx++) {
      const cx = eyeXs[idx], s = idx === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(cx - 46, eyeY + s * 6);
      ctx.quadraticCurveTo(cx, eyeY - 12, cx + 46, eyeY - s * 6);
      ctx.stroke();
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(cx - 34, eyeY + 18);
      ctx.quadraticCurveTo(cx, eyeY + 8, cx + 34, eyeY + 18);
      ctx.stroke();
      ctx.lineWidth = 13;
    }
    ctx.restore();
  } else {
    const eyeR = P.eyeR;
    const openY = Math.max(0.06, 1.0 - blinkAmt * 0.94);
    for (let idx = 0; idx < 2; idx++) {
      const cx = eyeXs[idx], side = idx === 0 ? -1 : 1;
      ctx.save();
      ctx.translate(cx, eyeY);
      ctx.scale(1.0, openY);

      ctx.fillStyle = P.emerald > 0.5 ? '#072c1e' : WHITE;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      if (P.sharp > 0.5) ctx.roundRect(-55, -38, 110, 78, 20);
      else ctx.arc(0, 0, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(110,128,158,0.22)';
      ctx.fillRect(-64, -54, 128, 20);

      const ir = Math.max(10.5, lerp(eyeR * 0.60, 11.5, P.pin));
      const iy = dy + P.sharp * 4;

      if (P.emerald > 0.45) {
        // ICONIC BRIGGS NEON EMERALD GLOW EYES (1:02!)
        const eg = ctx.createRadialGradient(dx, iy, 4, dx, iy, 54);
        eg.addColorStop(0.0, '#ffffff');
        eg.addColorStop(0.28, '#58ffc4');
        eg.addColorStop(0.65, '#10d47e');
        eg.addColorStop(1.0, 'rgba(16,212,126,0.0)');
        ctx.fillStyle = eg;
        ctx.fillRect(-62, -48, 124, 96);
        ctx.fillStyle = '#063420';
        ctx.beginPath();
        ctx.arc(dx, iy, 9.5, 0, Math.PI * 2);
        ctx.fill();
        // Horizontal emerald lens streak
        ctx.fillStyle = 'rgba(180,255,228,0.85)';
        ctx.fillRect(-58, iy - 5, 116, 10);
      } else {
        const ig = ctx.createLinearGradient(dx, iy - ir, dx, iy + ir);
        ig.addColorStop(0.0, P.pin > 0.7 ? '#151822' : st.irisTop);
        ig.addColorStop(0.55, P.pin > 0.7 ? '#151822' : st.irisMid);
        ig.addColorStop(1.0, P.pin > 0.7 ? '#2c3244' : st.irisBot);
        ctx.fillStyle = ig;
        ctx.strokeStyle = INK;
        ctx.lineWidth = lerp(5, 2.5, P.pin);
        ctx.beginPath();
        ctx.arc(dx, iy, ir, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (P.pin < 0.75) {
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(dx, iy, ir * 0.44, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = WHITE;
          ctx.beginPath();
          ctx.arc(dx - ir * 0.34, iy - ir * 0.34, ir * 0.27, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sharp battle eyelid tilt
      if (P.lidTilt > 0.8) {
        ctx.fillStyle = st.skin;
        ctx.beginPath();
        ctx.moveTo(-68, -64); ctx.lineTo(68, -64);
        ctx.lineTo(68, -28 + side * P.lidTilt);
        ctx.lineTo(-68, -28 - side * P.lidTilt);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.moveTo(-64, -28 - side * P.lidTilt);
        ctx.lineTo(64, -28 + side * P.lidTilt);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }
  }

  // ==================== EYEBROWS ====================
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12.5;
  ctx.lineCap = 'round';
  for (let idx = 0; idx < 2; idx++) {
    const cx = eyeXs[idx], side = idx === 0 ? -1 : 1;
    const innerX = cx - side * 44, outerX = cx + side * 46;
    const dyIn = P.browSlope * 22;
    const dyOut = -P.browSlope * 14;
    ctx.beginPath();
    ctx.moveTo(outerX, P.browY + dyOut);
    ctx.quadraticCurveTo(cx, P.browY - 12, innerX, P.browY + dyIn);
    ctx.stroke();
  }
  ctx.restore();

  // ==================== ZERO-OVAL EXPRESSIVE BATTLE MOUTH ====================
  const openAmt = clamp(P.mouthOpen, 0, 1.05);
  const mw = P.mouthW;
  const tremM = P.pin > 0.5 ? Math.sin(t * 50) * 1.8 : 0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (P.grit > 0.45) {
    // Clenched rectangular grit-teeth bar with vertical tooth partitions
    const gy = 382 + tremM;
    const gh = lerp(30, 44, openAmt);
    ctx.fillStyle = WHITE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8.0;
    ctx.beginPath();
    ctx.roundRect(256 - mw, gy - gh * 0.5, mw * 2, gh, 10);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(256 - mw + 6, gy);
    ctx.lineTo(256 + mw - 6, gy);
    ctx.stroke();
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(256 + k * (mw * 0.34), gy - gh * 0.46);
      ctx.lineTo(256 + k * (mw * 0.34), gy + gh * 0.46);
      ctx.stroke();
    }
  } else if (P.mouthCurve >= -0.05) {
    if (openAmt < 0.24) {
      // Cocky diagonal smirk stroke
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(256 - mw * 0.85, 378);
      ctx.quadraticCurveTo(256 + 10, 386, 256 + mw, 348);
      ctx.stroke();
    } else {
      // Flat-top wide battle D-grin with sharp upper teeth (Briggs emerald-eye grin!)
      const topY = 356;
      const dH = lerp(36, 68, clamp((openAmt - 0.24) / 0.76, 0, 1));
      ctx.beginPath();
      ctx.moveTo(256 - mw, topY);
      ctx.lineTo(256 + mw, topY);
      ctx.bezierCurveTo(256 + mw * 0.90, topY + dH, 256 - mw * 0.90, topY + dH, 256 - mw, topY);
      ctx.closePath();
      ctx.fillStyle = WHITE;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      ctx.stroke();
      ctx.lineWidth = 4.2;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(256 + k * (mw * 0.33), topY + 2);
        ctx.lineTo(256 + k * (mw * 0.33), topY + dH * 0.65);
        ctx.stroke();
      }
    }
  } else {
    if (openAmt < 0.26) {
      // Determined taut battle line / frown stroke
      const fy = 382;
      const arch = 18 * Math.abs(P.mouthCurve);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(256 - mw, fy);
      ctx.quadraticCurveTo(256, fy - arch, 256 + mw, fy);
      ctx.stroke();
    } else {
      // Wide arched inverted-D anime battle scream / shock roar with teeth & tongue (ZERO oval!)
      const f = clamp((openAmt - 0.26) / 0.74, 0, 1);
      const baseY = lerp(396, 422, f) + tremM;
      const peakY = lerp(362, 336, f) + tremM;
      const dipY = baseY - lerp(8, 14, f);
      ctx.beginPath();
      ctx.moveTo(256 - mw, baseY);
      ctx.bezierCurveTo(256 - mw * 0.60, peakY, 256 + mw * 0.60, peakY, 256 + mw, baseY);
      ctx.quadraticCurveTo(256, dipY, 256 - mw, baseY);
      ctx.closePath();
      ctx.fillStyle = MOUTH_DK;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = TONGUE;
      ctx.beginPath();
      ctx.moveTo(256 - mw * 0.62, baseY + 6);
      ctx.quadraticCurveTo(256, peakY + (baseY - peakY) * 0.56, 256 + mw * 0.62, baseY + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(256 - mw, baseY + 2);
      ctx.bezierCurveTo(256 - mw * 0.60, peakY + 4, 256 + mw * 0.60, peakY + 4, 256 + mw, baseY + 2);
      ctx.stroke();
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(256 - mw * 0.85, baseY + 2);
      ctx.quadraticCurveTo(256, dipY + 4, 256 + mw * 0.85, baseY + 2);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Dynamic anime sweat drops
  if (P.sweat > 0.12) {
    const slide = ((t * 1.3 + phaseOffset) % 1.0) * 20;
    drawSweatDrop(ctx, 92, 172 + slide, 0.86, P.sweat);
    if (P.sweat > 0.68) drawSweatDrop(ctx, 420, 188 + ((slide + 10) % 20), 0.72, (P.sweat - 0.68) / 0.32);
  }
}
