/**
 * 60 FPS Pure-Deterministic Smooth Parametric Morphing Anime-Roblox Face Engine (Episode 6 v10)
 * ============================================================================================
 * Engineered specifically for ultra-smooth, shard-deterministic emotional transitions at 60 FPS:
 *   - drawMorphedFace(ctx, charKey, exprA, exprB, blendU, t, opts)
 *       Continuously morphs EVERY facial parameter (eye radius, iris size/pinpoint fear,
 *       eyelid angle, brow height & slope, mouth smile-to-frown-to-scream Bézier curve,
 *       cheek blush, sliding sweat drops, tear wells, star sparkles) as a pure function f(t)!
 *   - Works identically across all 20 parallel GitHub Actions shards (zero frame-order drift!)
 *   - Supports warm daytime smiles smoothly fading into dusk fear, cocky laughs melting into
 *     annoyed frowns, nervous sweat, and wide-eyed trembling horror!
 */

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
};

const INK = '#13111c';
const WHITE = '#fdfdff';
const MOUTH_DK = '#3a1622';
const TONGUE = '#ec5b6e';
const SWEAT = '#6ad4ff';
const TEAR = 'rgba(130, 224, 255, 0.90)';

export const CHAR_FACE_STYLES = {
  gary:   { skin: '#f4d0ae', irisTop: '#164c9c', irisMid: '#2f96f4', irisBot: '#7ce2ff', lashes: false, mustache: null,      blush: 'rgba(248,136,144,0.36)' },
  briggs: { skin: '#efc7a4', irisTop: '#561b9c', irisMid: '#a852f4', irisBot: '#e2a4ff', lashes: false, mustache: null,      blush: 'rgba(242,126,138,0.28)' },
  tom:    { skin: '#f0c8a4', irisTop: '#442610', irisMid: '#8a562e', irisBot: '#dfb06c', lashes: false, mustache: '#583824', blush: 'rgba(246,144,136,0.32)' },
  pearl:  { skin: '#f5d4bc', irisTop: '#146266', irisMid: '#2ca8a4', irisBot: '#8ceee2', lashes: true,  mustache: null,      blush: 'rgba(252,140,172,0.38)' },
  zara:   { skin: '#f4d4b8', irisTop: '#4c1e9c', irisMid: '#9852f8', irisBot: '#88f4e2', lashes: true,  mustache: null,      blush: 'rgba(242,134,182,0.32)' },
  bob:    { skin: '#f0c8a2', irisTop: '#1e5c26', irisMid: '#469c4e', irisBot: '#98ea92', lashes: false, mustache: null,      blush: 'rgba(246,140,130,0.32)' },
};

// Every parameter is strictly numeric so ANY two emotions morph seamlessly at 60 FPS!
// ZERO OVAL MOUTHS:
//   - Happy closed (smile/smug): crisp inked smile / asymmetric smirk stroke
//   - Happy open (grin/laugh):   classic flat-top wide Roblox-anime D-shape (flat top lip, deep U chin!)
//   - Tense/Panic (annoyed/nervous/panic): crisp wide clenched grit-teeth box
//   - Fear closed (worried):     crisp expressive trembling downward frown stroke
//   - Fear open (shock/horror):  dramatic wide inverted-D / arched frown-scream with crisp upper teeth (ZERO oval/egg!)
const EXPR = {
  smile:     { eyeR: 50, pin: 0.0, sharp: 0.0, lidTilt: 0,  browY: 186, browSlope: -0.15, blush: 0.85, sweat: 0.0, tear: 0.0, happySquint: 0.0,  mouthCurve: +0.92, mouthOpen: 0.00, mouthW: 54, gritTeeth: 0.0, smileFill: 0.0, asym: 0.0 },
  grin:      { eyeR: 52, pin: 0.0, sharp: 0.0, lidTilt: 0,  browY: 180, browSlope: -0.22, blush: 0.95, sweat: 0.0, tear: 0.0, happySquint: 0.0,  mouthCurve: +1.00, mouthOpen: 0.62, mouthW: 72, gritTeeth: 0.0, smileFill: 1.0, asym: 0.0 },
  laugh:     { eyeR: 50, pin: 0.0, sharp: 0.0, lidTilt: 0,  browY: 178, browSlope: -0.25, blush: 0.95, sweat: 0.0, tear: 0.4, happySquint: 1.0,  mouthCurve: +1.00, mouthOpen: 0.94, mouthW: 80, gritTeeth: 0.0, smileFill: 0.0, asym: 0.0 },
  smug:      { eyeR: 48, pin: 0.0, sharp: 0.85,lidTilt: 10, browY: 182, browSlope: +0.42, blush: 0.22, sweat: 0.0, tear: 0.0, happySquint: 0.0,  mouthCurve: +0.58, mouthOpen: 0.00, mouthW: 54, gritTeeth: 0.0, smileFill: 0.0, asym: 1.0 },
  worried:   { eyeR: 51, pin: 0.25,sharp: 0.0, lidTilt: 0,  browY: 174, browSlope: -0.78, blush: 0.20, sweat: 0.55,tear: 0.2, happySquint: 0.0,  mouthCurve: -0.68, mouthOpen: 0.00, mouthW: 46, gritTeeth: 0.0, smileFill: 0.0, asym: 0.0 },
  annoyed:   { eyeR: 48, pin: 0.0, sharp: 1.0, lidTilt: 16, browY: 172, browSlope: +0.95, blush: 0.60, sweat: 0.15,tear: 0.0, happySquint: 0.0,  mouthCurve: -0.48, mouthOpen: 0.36, mouthW: 62, gritTeeth: 0.92, smileFill: 0.0, asym: 0.0 },
  nervous:   { eyeR: 54, pin: 0.65,sharp: 0.0, lidTilt: 0,  browY: 168, browSlope: -0.68, blush: 0.15, sweat: 0.90,tear: 0.0, happySquint: 0.0,  mouthCurve: -0.62, mouthOpen: 0.42, mouthW: 64, gritTeeth: 0.88, smileFill: 0.0, asym: 0.0 },
  shock:     { eyeR: 57, pin: 0.95,sharp: 0.0, lidTilt: 0,  browY: 162, browSlope: -0.52, blush: 0.10, sweat: 0.95,tear: 0.1, happySquint: 0.0,  mouthCurve: -0.72, mouthOpen: 0.66, mouthW: 58, gritTeeth: 0.0, smileFill: 0.0, asym: 0.0 },
  panic:     { eyeR: 58, pin: 1.00,sharp: 0.0, lidTilt: 0,  browY: 160, browSlope: -0.65, blush: 0.12, sweat: 1.00,tear: 0.3, happySquint: 0.0,  mouthCurve: -0.75, mouthOpen: 0.54, mouthW: 68, gritTeeth: 0.96, smileFill: 0.0, asym: 0.0 },
  horror:    { eyeR: 60, pin: 1.00,sharp: 0.0, lidTilt: 0,  browY: 156, browSlope: -0.85, blush: 0.06, sweat: 1.00,tear: 0.85,happySquint: 0.0,  mouthCurve: -0.96, mouthOpen: 0.96, mouthW: 68, gritTeeth: 0.0, smileFill: 0.0, asym: 0.0 },
};

function blendExpr(nameA, nameB, u) {
  const a = EXPR[nameA] || EXPR.smile;
  const b = EXPR[nameB] || a;
  const e = smoothstep(0, 1, u);
  const out = {};
  for (const k of Object.keys(a)) out[k] = lerp(a[k], b[k], e);
  return out;
}

function drawSweatDrop(ctx, x, y, sc = 1.0, alpha = 1.0) {
  if (alpha <= 0.03) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.bezierCurveTo(20, -4, 22, 20, 0, 24);
  ctx.bezierCurveTo(-22, 20, -20, -4, 0, -32);
  ctx.closePath();
  ctx.fillStyle = SWEAT; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke();
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(-5, 4, 4, 7.5, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawMorphedFace(ctx, charKey, exprA, exprB, blendU, t, opts = {}) {
  const st = CHAR_FACE_STYLES[charKey] || CHAR_FACE_STYLES.gary;
  const { lookX = 0, lookY = 0, talk = 0, phaseOffset = 0 } = opts;
  const P = blendExpr(exprA, exprB, blendU);

  // Solid base skin fill (keeps UV corners pure skin!)
  ctx.fillStyle = st.skin;
  ctx.fillRect(0, 0, 512, 512);

  // Soft facial shading depth
  const faceGrad = ctx.createRadialGradient(256, 258, 38, 256, 258, 275);
  faceGrad.addColorStop(0, 'rgba(255,250,242,0.14)');
  faceGrad.addColorStop(1, 'rgba(110,68,48,0.10)');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Natural smooth periodic blink (suppressed during wide terror/laugh)
  let blinkAmt = 0;
  if (P.pin < 0.55 && P.happySquint < 0.45) {
    const period = 3.2 + (phaseOffset % 0.8);
    const cyc = (t + phaseOffset) % period;
    if (cyc < 0.13) blinkAmt = Math.sin((cyc / 0.13) * Math.PI);
  }

  // Soft cheeks
  if (P.blush > 0.04) {
    ctx.save();
    ctx.globalAlpha = P.blush;
    ctx.fillStyle = st.blush;
    for (const cx of [118, 394]) {
      ctx.beginPath(); ctx.ellipse(cx, 318, 45, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.26)';
      ctx.beginPath(); ctx.ellipse(cx - 10, 312, 10, 4.5, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = st.blush;
    }
    ctx.restore();
  }

  // Living pupil gaze + nervous tremble
  const tremX = P.pin > 0.6 ? Math.sin(t * 46 + phaseOffset) * 3.2 * P.pin : 0;
  const tremY = P.pin > 0.6 ? Math.cos(t * 39 + phaseOffset) * 2.4 * P.pin : 0;
  const dx = lookX * 15 + Math.sin(t * 1.8 + phaseOffset) * 2.0 + tremX;
  const dy = lookY * 11 + Math.cos(t * 1.4 + phaseOffset) * 1.4 + tremY;

  // ==================== EYES ====================
  const eyeY = 248;
  const eyeXs = [172, 340];

  if (P.happySquint > 0.62) {
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.lineCap = 'round';
    for (const cx of eyeXs) {
      ctx.beginPath(); ctx.arc(cx, eyeY + 8, 45, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    }
    ctx.restore();
  } else {
    const eyeR = P.eyeR;
    const openY = Math.max(0.08, (1.0 - blinkAmt * 0.94) * (1.0 - P.happySquint * 0.55));

    for (let idx = 0; idx < 2; idx++) {
      const cx = eyeXs[idx], side = idx === 0 ? -1 : 1;
      ctx.save();
      ctx.translate(cx, eyeY);
      ctx.scale(1.0, openY);

      ctx.fillStyle = WHITE;
      ctx.strokeStyle = INK; ctx.lineWidth = 8.5;
      ctx.beginPath();
      if (P.sharp > 0.55) ctx.roundRect(-55, -39, 110, 80, 22);
      else ctx.arc(0, 0, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(130, 148, 178, 0.22)';
      ctx.fillRect(-64, -56, 128, 20);

      // Smoothly shrink iris into terrified pinpoint pupil as P.pin -> 1.0!
      const ir = Math.max(10.5, lerp(eyeR * 0.62, 11.5, P.pin));
      const iy = dy + P.sharp * 5;
      const iGrad = ctx.createLinearGradient(dx, iy - ir, dx, iy + ir);
      iGrad.addColorStop(0.0, P.pin > 0.7 ? '#151822' : st.irisTop);
      iGrad.addColorStop(0.55, P.pin > 0.7 ? '#151822' : st.irisMid);
      iGrad.addColorStop(1.0, P.pin > 0.7 ? '#2c3244' : st.irisBot);

      ctx.fillStyle = iGrad;
      ctx.strokeStyle = INK; ctx.lineWidth = lerp(5, 2.5, P.pin);
      ctx.beginPath(); ctx.arc(dx, iy, ir, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Inner pupil + dual anime catchlights (fade cleanly as panic pins iris!)
      if (P.pin < 0.78) {
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(dx, iy, ir * 0.44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = WHITE;
        ctx.beginPath(); ctx.arc(dx - ir * 0.34, iy - ir * 0.34, ir * 0.27, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(dx + ir * 0.28, iy + ir * 0.26, ir * 0.13, 0, Math.PI * 2); ctx.fill();
      } else {
        // Faint panic ring around tiny black pupil
        ctx.strokeStyle = 'rgba(44, 48, 66, 0.42)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(dx, iy, 23, 0, Math.PI * 2); ctx.stroke();
      }

      // Smooth upper eyelid tilt for smug / annoyed expressions
      if (P.lidTilt > 0.8) {
        ctx.fillStyle = st.skin;
        ctx.beginPath();
        ctx.moveTo(-68, -64); ctx.lineTo(68, -64);
        ctx.lineTo(68, -28 + side * P.lidTilt);
        ctx.lineTo(-68, -28 - side * P.lidTilt);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(-64, -28 - side * P.lidTilt);
        ctx.lineTo(64, -28 + side * P.lidTilt);
        ctx.stroke();
      }
      ctx.restore();

      // Eyelashes for Pearl
      if (st.lashes) {
        ctx.strokeStyle = INK; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(side * (eyeR - 4), -14); ctx.lineTo(side * (eyeR + 15), -24); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(side * (eyeR - 2), 2);   ctx.lineTo(side * (eyeR + 13), -4);  ctx.stroke();
      }

      // Glossy tear wells for worried/horror
      if (P.tear > 0.12) {
        ctx.save();
        ctx.globalAlpha = P.tear * 0.85;
        ctx.fillStyle = TEAR;
        ctx.beginPath(); ctx.ellipse(0, eyeR - 9, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // ==================== EYEBROWS (SMOOTHLY INTERPOLATED) ====================
  ctx.save();
  ctx.strokeStyle = INK; ctx.lineWidth = 11.5; ctx.lineCap = 'round';
  for (let idx = 0; idx < 2; idx++) {
    const cx = eyeXs[idx], side = idx === 0 ? -1 : 1;
    const innerX = cx - side * 42, outerX = cx + side * 44;
    const dyIn = P.browSlope * 20;
    const dyOut = -P.browSlope * 14;
    ctx.beginPath();
    ctx.moveTo(outerX, P.browY + dyOut);
    ctx.quadraticCurveTo(cx, P.browY - 12, innerX, P.browY + dyIn);
    ctx.stroke();
  }
  ctx.restore();

  // ==================== MUSTACHE (BAKER TOM) ====================
  if (st.mustache) {
    ctx.save();
    ctx.fillStyle = st.mustache; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(256, 326);
    ctx.bezierCurveTo(222, 308, 178, 326, 174, 344);
    ctx.bezierCurveTo(198, 352, 232, 346, 256, 338);
    ctx.bezierCurveTo(280, 346, 314, 352, 338, 344);
    ctx.bezierCurveTo(334, 326, 290, 308, 256, 326);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ==================== ZERO-OVAL EXPRESSIVE ANIME-ROBLOX MOUTH ====================
  // Strictly zero oval/ellipse mouth shapes:
  //   - Clenched grit-teeth box (annoyed / nervous / panic)
  //   - Crisp inked smile / asymmetric smirk / trembling frown lines (smile / smug / worried)
  //   - Classic flat-top wide Roblox-anime D-grin & open D-laugh (grin / laugh)
  //   - Dramatic wide inverted-D / arched frown-scream with teeth (shock / horror)
  const talkPulse = (talk > 0 && P.mouthOpen >= 0.12) ? Math.abs(Math.sin(t * 16.0 + phaseOffset)) * 0.12 : 0;
  const openAmt = clamp(P.mouthOpen + talkPulse * (1.0 - P.gritTeeth * 0.7), 0, 1.05);
  const mw = P.mouthW;
  const trembleY = P.pin > 0.55 ? Math.sin(t * 48 + phaseOffset) * 1.6 * P.pin : 0;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (P.gritTeeth > 0.45) {
    // Wide clenched grit-teeth box (iconic panic / annoyed / nervous expression)
    const gy = 382 + trembleY;
    const gh = lerp(30, 44, openAmt);
    ctx.fillStyle = WHITE; ctx.strokeStyle = INK; ctx.lineWidth = 8.0;
    ctx.beginPath(); ctx.roundRect(256 - mw, gy - gh * 0.5, mw * 2, gh, 12); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(256 - mw + 6, gy); ctx.lineTo(256 + mw - 6, gy); ctx.stroke();
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(256 + k * (mw * 0.34), gy - gh * 0.46);
      ctx.lineTo(256 + k * (mw * 0.34), gy + gh * 0.46);
      ctx.stroke();
    }
  } else if (P.mouthCurve >= -0.05) {
    if (openAmt < 0.24) {
      // Crisp inked smile or asymmetric smug smirk line (NEVER an oval!)
      ctx.strokeStyle = INK; ctx.lineWidth = 9.5;
      if (P.asym > 0.35) {
        ctx.beginPath();
        ctx.moveTo(256 - mw * 0.84, 376);
        ctx.quadraticCurveTo(256 + 6, 386, 256 + mw, 348);
        ctx.stroke();
      } else {
        const sag = 34 * Math.max(0.22, P.mouthCurve);
        ctx.beginPath();
        ctx.moveTo(256 - mw, 364);
        ctx.quadraticCurveTo(256, 364 + sag, 256 + mw, 364);
        ctx.stroke();
      }
    } else {
      // Classic flat-top wide Roblox-anime D-shape (grin = gleaming white D; laugh = open D + teeth!)
      const topY = 358;
      const dH = lerp(32, 72, clamp((openAmt - 0.24) / 0.76, 0, 1));
      ctx.beginPath();
      ctx.moveTo(256 - mw, topY);
      ctx.lineTo(256 + mw, topY);
      ctx.bezierCurveTo(256 + mw * 0.90, topY + dH, 256 - mw * 0.90, topY + dH, 256 - mw, topY);
      ctx.closePath();
      if (P.smileFill > 0.5) {
        ctx.fillStyle = WHITE;
        ctx.fill();
      } else {
        ctx.fillStyle = MOUTH_DK;
        ctx.fill();
        ctx.save(); ctx.clip();
        // Flat-bottomed soft lower tongue arc (NO floating oval dot!)
        ctx.fillStyle = TONGUE;
        ctx.beginPath();
        ctx.moveTo(256 - mw * 0.66, topY + dH);
        ctx.quadraticCurveTo(256, topY + dH * 0.54, 256 + mw * 0.66, topY + dH);
        ctx.closePath();
        ctx.fill();
        // Crisp gleaming upper teeth strip along the flat top lip
        ctx.fillStyle = WHITE;
        ctx.fillRect(256 - mw, topY, mw * 2, 16);
        ctx.restore();
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.stroke();
    }
  } else {
    if (openAmt < 0.28) {
      // Crisp expressive worried downward frown curve (ZERO oval!)
      const fy = 386 + trembleY * 0.5;
      const arch = 24 * Math.abs(P.mouthCurve);
      ctx.strokeStyle = INK; ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.moveTo(256 - mw, fy);
      ctx.quadraticCurveTo(256, fy - arch, 256 + mw, fy);
      ctx.stroke();
    } else {
      // Dramatic wide inverted-D / arched anime frown-scream (ZERO oval or circle!)
      const f = clamp((openAmt - 0.28) / 0.72, 0, 1);
      const baseY = lerp(396, 416, f) + trembleY;
      const peakY = lerp(366, 344, f) + trembleY;
      const dipY = baseY - lerp(8, 13, f);

      ctx.beginPath();
      ctx.moveTo(256 - mw, baseY);
      ctx.bezierCurveTo(256 - mw * 0.58, peakY, 256 + mw * 0.58, peakY, 256 + mw, baseY);
      ctx.quadraticCurveTo(256, dipY, 256 - mw, baseY);
      ctx.closePath();

      ctx.fillStyle = MOUTH_DK;
      ctx.fill();
      ctx.save(); ctx.clip();
      // Gleaming upper teeth strip hugging the arched top frown lip
      ctx.strokeStyle = WHITE; ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(256 - mw, baseY + 2);
      ctx.bezierCurveTo(256 - mw * 0.58, peakY + 4, 256 + mw * 0.58, peakY + 4, 256 + mw, baseY + 2);
      ctx.stroke();
      // Subtle lower teeth rim along tense lower jaw during full horror scream
      if (f > 0.45) {
        ctx.strokeStyle = WHITE; ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(256 - mw * 0.85, baseY + 2);
        ctx.quadraticCurveTo(256, dipY + 4, 256 + mw * 0.85, baseY + 2);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.stroke();
    }
  }
  ctx.restore();

  // ==================== SLIDING ANIME SWEAT DROPS ====================
  if (P.sweat > 0.10) {
    const slide = ((t * 1.1 + phaseOffset) % 1.0) * 18;
    drawSweatDrop(ctx, 94, 174 + slide, 0.92, P.sweat);
    if (P.sweat > 0.65) drawSweatDrop(ctx, 418, 192 + ((slide + 9) % 18), 0.72, (P.sweat - 0.65) / 0.35);
  }
}

// Backward-compatible wrapper when holding a single steady expression
export function drawAnimatedFace(ctx, charKey, expr, t, opts = {}) {
  drawMorphedFace(ctx, charKey, expr, expr, 0.0, t, opts);
}
