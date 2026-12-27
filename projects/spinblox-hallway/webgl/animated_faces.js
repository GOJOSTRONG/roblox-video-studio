/**
 * 60 FPS Continuous Parametric Morphing Anime-Roblox Face Engine (Episode 3 v7.2)
 * ===============================================================================
 * - Smooth 0.16s parametric morphing between expressions (zero abrupt 1-frame snaps!)
 * - Illustrated multi-tone shaded irises (deep shadow top -> vibrant mid -> lower bounce)
 * - Natural periodic double-blinking, pupil micro-saccades, VO-synced speech mouth
 * - Spinning anime star sparkles, quivering panic pupils, sliding sweat drops, joyful tears
 * - Zero floating 2D emoticons — pure high-craft 3D character acting!
 */

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;

const INK = '#13111c';
const WHITE = '#fdfdff';
const MOUTH_DK = '#3b1723';
const TONGUE = '#ec5b6e';
const SWEAT = '#6ad4ff';
const TEAR = 'rgba(130, 224, 255, 0.90)';

export const CHAR_FACE_STYLES = {
  gary:   { skin: '#f4d0ae', irisTop: '#164c9c', irisMid: '#2f96f4', irisBot: '#7ce2ff', irisHiTop: '#c46c00', irisHiMid: '#ffd84a', irisHiBot: '#fff8b8', lashes: false, mustache: null,      blush: 'rgba(248,136,144,0.36)' },
  briggs: { skin: '#efc7a4', irisTop: '#561b9c', irisMid: '#a852f4', irisBot: '#e2a4ff', irisHiTop: '#7622c8', irisHiMid: '#d67eff', irisHiBot: '#f6d4ff', lashes: false, mustache: null,      blush: 'rgba(242,126,138,0.28)' },
  hooks:  { skin: '#e6be9c', irisTop: '#185c6e', irisMid: '#38b2c4', irisBot: '#8ef0f8', irisHiTop: '#1c7e8c', irisHiMid: '#58dce8', irisHiBot: '#c2faff', lashes: false, mustache: null,      blush: 'rgba(236,132,124,0.28)' },
  zara:   { skin: '#f4d4b8', irisTop: '#4c1e9c', irisMid: '#9852f8', irisBot: '#88f4e2', irisHiTop: '#249c8c', irisHiMid: '#58f0d8', irisHiBot: '#c6fff6', lashes: true,  mustache: null,      blush: 'rgba(242,134,182,0.32)' },
  tom:    { skin: '#f0c8a4', irisTop: '#442610', irisMid: '#8a562e', irisBot: '#dfb06c', irisHiTop: '#b87610', irisHiMid: '#ffc844', irisHiBot: '#fff0a8', lashes: false, mustache: '#583824', blush: 'rgba(246,144,136,0.32)' },
  pearl:  { skin: '#f5d4bc', irisTop: '#146266', irisMid: '#2ca8a4', irisBot: '#8ceee2', irisHiTop: '#c43e76', irisHiMid: '#ff84b2', irisHiBot: '#ffd2e4', lashes: true,  mustache: null,      blush: 'rgba(252,140,172,0.38)' },
  bob:    { skin: '#f0c8a2', irisTop: '#1e5c26', irisMid: '#469c4e', irisBot: '#98ea92', irisHiTop: '#327c38', irisHiMid: '#7ee078', irisHiBot: '#ccf8c8', lashes: false, mustache: null,      blush: 'rgba(246,140,130,0.32)' },
};

// Parametric expression targets for smooth 60 FPS blending!
const EXPR_PARAMS = {
  chill:     { eyeR: 49, sharp: 0.0, pin: 0.0, star: 0.0, glow: 0.0, lidTilt: 0,  browY: 194, browSlope: 0.0,  blush: 0.70, sweat: 0.0, tear: 0.0, mouthMode: 'smile' },
  grin:      { eyeR: 50, sharp: 0.0, pin: 0.0, star: 0.2, glow: 0.2, lidTilt: 0,  browY: 186, browSlope: -0.1, blush: 0.85, sweat: 0.0, tear: 0.0, mouthMode: 'grin' },
  hype:      { eyeR: 53, sharp: 0.0, pin: 0.0, star: 1.0, glow: 0.9, lidTilt: 0,  browY: 178, browSlope: -0.2, blush: 0.95, sweat: 0.0, tear: 0.0, mouthMode: 'grin' },
  sparkle:   { eyeR: 54, sharp: 0.0, pin: 0.0, star: 1.0, glow: 1.0, lidTilt: 0,  browY: 180, browSlope: -0.15,blush: 1.00, sweat: 0.0, tear: 0.0, mouthMode: 'grin' },
  focus:     { eyeR: 49, sharp: 0.9, pin: 0.0, star: 0.0, glow: 0.0, lidTilt: 10, browY: 176, browSlope: 0.9,  blush: 0.25, sweat: 0.0, tear: 0.0, mouthMode: 'smirk' },
  locked_in: { eyeR: 51, sharp: 1.0, pin: 0.0, star: 0.35,glow: 1.0, lidTilt: 12, browY: 172, browSlope: 1.0,  blush: 0.25, sweat: 0.0, tear: 0.0, mouthMode: 'smirk' },
  smug:      { eyeR: 49, sharp: 0.85,pin: 0.0, star: 0.0, glow: 0.0, lidTilt: 9,  browY: 182, browSlope: 0.5,  blush: 0.20, sweat: 0.0, tear: 0.0, mouthMode: 'smirk' },
  annoyed:   { eyeR: 48, sharp: 1.0, pin: 0.0, star: 0.0, glow: 0.0, lidTilt: 15, browY: 174, browSlope: 1.0,  blush: 0.90, sweat: 0.0, tear: 0.0, mouthMode: 'grit' },
  sad:       { eyeR: 50, sharp: 0.0, pin: 0.0, star: 0.0, glow: 0.0, lidTilt: 0,  browY: 174, browSlope: -1.0, blush: 0.70, sweat: 0.0, tear: 1.0, mouthMode: 'frown' },
  shock:     { eyeR: 56, sharp: 0.0, pin: 1.0, star: 0.0, glow: 0.0, lidTilt: 0,  browY: 168, browSlope: -0.3, blush: 0.15, sweat: 0.85,tear: 0.0, mouthMode: 'o_shock' },
  panic:     { eyeR: 57, sharp: 0.0, pin: 1.0, star: 0.0, glow: 0.0, lidTilt: 0,  browY: 166, browSlope: -0.5, blush: 0.20, sweat: 1.00,tear: 0.0, mouthMode: 'grit' },
  horror:    { eyeR: 58, sharp: 0.0, pin: 1.0, star: 0.0, glow: 0.0, lidTilt: 0,  browY: 162, browSlope: -0.7, blush: 0.10, sweat: 1.00,tear: 1.0, mouthMode: 'jawdrop' },
  laugh:     { eyeR: 48, sharp: 0.0, pin: 0.0, star: 0.0, glow: 0.0, lidTilt: 0,  browY: 184, browSlope: -0.2, blush: 0.90, sweat: 0.0, tear: 0.85,mouthMode: 'laugh' },
  flinch:    { eyeR: 48, sharp: 0.0, pin: 0.0, star: 0.0, glow: 0.0, lidTilt: 0,  browY: 176, browSlope: -0.8, blush: 0.75, sweat: 0.95,tear: 0.0, mouthMode: 'grit' },
};

// Deterministic per-character morph memory (resets cleanly on timestamp jumps across parallel shards!)
const morphCache = new Map();

function getBlendedParams(charKey, expr, t) {
  const target = EXPR_PARAMS[expr] || EXPR_PARAMS.chill;
  const prev = morphCache.get(charKey);
  // If same frame or non-sequential jump (e.g. Gate 2 jump / new shard start), snap cleanly to target!
  if (!prev || Math.abs(t - prev.lastT) > 0.25 || t < prev.lastT) {
    const fresh = { ...target, curExpr: expr, from: target, to: target, startT: t, lastT: t };
    morphCache.set(charKey, fresh);
    return target;
  }
  if (expr !== prev.curExpr) {
    // Capture current interpolated numeric pose as new starting pose for 0.16s smooth ease!
    const curState = computeMorph(prev, t);
    prev.from = curState;
    prev.to = target;
    prev.curExpr = expr;
    prev.startT = t;
  }
  prev.lastT = t;
  return computeMorph(prev, t);
}

function computeMorph(entry, t) {
  const u = clamp((t - entry.startT) / 0.16);
  const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const a = entry.from, b = entry.to;
  return {
    eyeR: lerp(a.eyeR, b.eyeR, e),
    sharp: lerp(a.sharp, b.sharp, e),
    pin: lerp(a.pin, b.pin, e),
    star: lerp(a.star, b.star, e),
    glow: lerp(a.glow, b.glow, e),
    lidTilt: lerp(a.lidTilt, b.lidTilt, e),
    browY: lerp(a.browY, b.browY, e),
    browSlope: lerp(a.browSlope, b.browSlope, e),
    blush: lerp(a.blush, b.blush, e),
    sweat: lerp(a.sweat, b.sweat, e),
    tear: lerp(a.tear, b.tear, e),
    mouthMode: e < 0.45 ? a.mouthMode : b.mouthMode,
  };
}

function drawStar(ctx, cx, cy, rOut, rIn, col, rot = 0, alpha = 1.0) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? rOut : rIn;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

function drawSweat(ctx, x, y, sc = 1.0, alpha = 1.0) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.bezierCurveTo(22, -4, 24, 22, 0, 26);
  ctx.bezierCurveTo(-24, 22, -22, -4, 0, -34);
  ctx.closePath();
  ctx.fillStyle = SWEAT; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(-6, 4, 4.5, 8, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawAnimatedFace(ctx, charKey, expr, t, opts = {}) {
  const st = CHAR_FACE_STYLES[charKey] || CHAR_FACE_STYLES.gary;
  const { lookX = 0, lookY = 0, talk = 0, phaseOffset = 0 } = opts;
  const P = getBlendedParams(charKey, expr, t);

  // Solid skin canvas fill (keeps UV corner pure skin!)
  ctx.fillStyle = st.skin;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm temple & forehead gradient depth
  const faceGrad = ctx.createRadialGradient(256, 260, 40, 256, 260, 270);
  faceGrad.addColorStop(0, 'rgba(255,250,242,0.12)');
  faceGrad.addColorStop(1, 'rgba(130,82,56,0.08)');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Natural smooth periodic blinking (with occasional natural double-blink!)
  const canBlink = !['laugh', 'flinch', 'shock', 'horror', 'panic'].includes(expr);
  let blinkAmt = 0;
  if (canBlink) {
    const period = 3.25 + (phaseOffset % 0.85);
    const cyc = (t + phaseOffset) % period;
    if (cyc < 0.13) blinkAmt = Math.sin((cyc / 0.13) * Math.PI);
    else if (cyc > 0.20 && cyc < 0.31 && Math.floor((t + phaseOffset) / period) % 3 === 1) {
      blinkAmt = Math.sin(((cyc - 0.20) / 0.11) * Math.PI);
    }
  }

  // Soft warm illustrated cheeks + subtle anime blush sheen
  if (P.blush > 0.05) {
    ctx.save();
    ctx.globalAlpha = P.blush;
    ctx.fillStyle = expr === 'annoyed' ? 'rgba(244,104,114,0.44)' : st.blush;
    for (const cx of [118, 394]) {
      ctx.beginPath(); ctx.ellipse(cx, 318, 46, 21, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath(); ctx.ellipse(cx - 10, 312, 10, 4.5, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = expr === 'annoyed' ? 'rgba(244,104,114,0.44)' : st.blush;
    }
    ctx.restore();
  }

  // Living pupil tracking + subtle natural micro-saccades
  const dx = lookX * 14 + Math.sin(t * 1.9 + phaseOffset) * 2.4;
  const dy = lookY * 10 + Math.cos(t * 1.4 + phaseOffset) * 1.6;

  // ==================== EYES ====================
  const eyeY = 248;
  const eyeXs = [172, 340];

  if (expr === 'flinch') {
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(132, eyeY - 26); ctx.lineTo(208, eyeY); ctx.lineTo(132, eyeY + 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(380, eyeY - 26); ctx.lineTo(304, eyeY); ctx.lineTo(380, eyeY + 26); ctx.stroke();
    ctx.restore();
  } else if (expr === 'laugh') {
    ctx.save();
    ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.lineCap = 'round';
    for (const cx of eyeXs) {
      ctx.beginPath(); ctx.arc(cx, eyeY + 6, 46, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx - 42, eyeY - 4); ctx.lineTo(cx - 56, eyeY + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 42, eyeY - 4); ctx.lineTo(cx + 56, eyeY + 8); ctx.stroke();
      ctx.lineWidth = 13;
    }
    const tearBob = Math.sin(t * 10) * 4;
    ctx.fillStyle = TEAR; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    for (const tx of [104, 408]) {
      ctx.beginPath(); ctx.ellipse(tx, eyeY + 14 + tearBob, 18, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  } else {
    const eyeR = P.eyeR;
    const openY = Math.max(0.07, 1.0 - blinkAmt * 0.94);

    for (let idx = 0; idx < 2; idx++) {
      const cx = eyeXs[idx], side = idx === 0 ? -1 : 1;
      ctx.save();
      ctx.translate(cx, eyeY);
      ctx.scale(1.0, openY);

      if (P.glow > 0.05) {
        ctx.save();
        ctx.globalAlpha = P.glow * 0.36;
        ctx.fillStyle = expr === 'locked_in' ? '#ffd84a' : '#64ecff';
        ctx.beginPath(); ctx.arc(0, 0, eyeR + 16, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Soft sclera with subtle top eyelid ambient occlusion shadow
      ctx.fillStyle = WHITE;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      if (P.sharp > 0.5) ctx.roundRect(-56, -40, 112, 82, 24);
      else ctx.arc(0, 0, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.clip();

      // Subtle sclera top shadow crescent
      ctx.fillStyle = 'rgba(130, 148, 178, 0.22)';
      ctx.fillRect(-64, -56, 128, 22);

      const px = dx + P.pin * Math.sin(t * 44 + idx) * 3.4;
      const py = dy + (expr === 'sad' ? 10 : 0) + P.pin * Math.cos(t * 38 + idx) * 2.4;

      if (P.pin > 0.55) {
        // Quivering pinpoint shock iris
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(px, py, 11.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(42,46,62,0.45)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(px, py, 24, 0, Math.PI * 2); ctx.stroke();
      } else {
        // Illustrated multi-tone gradient anime iris!
        const ir = Math.round(eyeR * lerp(0.62, 0.42, P.pin));
        const iy = py + P.sharp * 5;
        const useHi = (expr === 'locked_in' || expr === 'sparkle' || expr === 'hype');
        const iGrad = ctx.createLinearGradient(px, iy - ir, px, iy + ir);
        iGrad.addColorStop(0.0, useHi ? st.irisHiTop : st.irisTop);
        iGrad.addColorStop(0.55, useHi ? st.irisHiMid : st.irisMid);
        iGrad.addColorStop(1.0, useHi ? st.irisHiBot : st.irisBot);

        ctx.fillStyle = iGrad;
        ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(px, iy, ir, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Luminous lower-crescent anime bounce highlight inside iris
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath(); ctx.ellipse(px, iy + ir * 0.48, ir * 0.52, ir * 0.22, 0, 0, Math.PI * 2); ctx.fill();

        // Deep pupil core
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(px, iy, 13.5, 0, Math.PI * 2); ctx.fill();

        // Twin glossy offset specular catchlights
        ctx.fillStyle = WHITE;
        ctx.beginPath(); ctx.arc(px - 11.5, iy - 11.5, 10.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 10.5, iy + 11.5, 4.8, 0, Math.PI * 2); ctx.fill();

        if (P.star > 0.08) {
          drawStar(ctx, px, iy, 19, 8, '#ffe052', t * 2.4, P.star);
        }
      }

      // Smoothly morphed angled upper eyelid!
      if (P.sharp > 0.05) {
        const tilt = P.lidTilt * P.sharp;
        const yIn = lerp(-52, -24 + tilt, P.sharp);
        const yOut = lerp(-54, -32 - tilt * 0.4, P.sharp);
        const yl = side < 0 ? yOut : yIn;
        const yr = side < 0 ? yIn : yOut;
        ctx.fillStyle = st.skin;
        ctx.beginPath();
        ctx.moveTo(-64, -58); ctx.lineTo(64, -58); ctx.lineTo(64, yr); ctx.lineTo(-64, yl);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(-62, yl); ctx.lineTo(62, yr); ctx.stroke();
      }
      ctx.restore(); // end clip

      // Bold upper eyelash arc for crisp anime readability
      ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, eyeR + 1, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      if (st.lashes && openY > 0.35) {
        ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(side * (eyeR - 6), -20); ctx.lineTo(side * (eyeR + 17), -35); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(side * (eyeR - 2), -6); ctx.lineTo(side * (eyeR + 15), -13); ctx.stroke();
      }
      ctx.restore();
    }

    // Smooth tears!
    if (P.tear > 0.05) {
      const tb = Math.sin(t * 8) * 3;
      ctx.save(); ctx.globalAlpha = P.tear; ctx.fillStyle = TEAR;
      ctx.beginPath(); ctx.ellipse(150, 294 + tb, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(362, 294 + tb, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // ==================== SMOOTH MORPHED EYEBROWS ====================
  ctx.save();
  ctx.strokeStyle = INK; ctx.lineCap = 'round';
  ctx.lineWidth = lerp(10, 14, Math.max(0, P.browSlope));
  const lift = P.pin * Math.sin(t * 28) * 3;
  const by = P.browY + lift;
  const sl = P.browSlope * 20;
  // Left eyebrow
  ctx.beginPath();
  ctx.moveTo(114, by - sl * 0.75);
  ctx.quadraticCurveTo(170, by - 14 + sl * 0.2, 224, by + sl);
  ctx.stroke();
  // Right eyebrow (asymmetric smirk lift on 'smug')
  const smugR = expr === 'smug' ? -14 : 0;
  ctx.beginPath();
  ctx.moveTo(398, by - sl * 0.75 + smugR);
  ctx.quadraticCurveTo(342, by - 14 + sl * 0.2 + smugR, 288, by + sl);
  ctx.stroke();
  ctx.restore();

  // ==================== OPTIONAL MUSTACHE (BAKER TOM!) ====================
  if (st.mustache) {
    const my = P.pin > 0.5 ? -10 : 0;
    ctx.save();
    ctx.fillStyle = st.mustache; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(256, 322 + my); ctx.lineTo(192, 336 + my); ctx.lineTo(178, 354 + my); ctx.lineTo(224, 354 + my); ctx.lineTo(256, 342 + my);
    ctx.lineTo(288, 354 + my); ctx.lineTo(334, 354 + my); ctx.lineTo(320, 336 + my); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ==================== MOUTH (SMOOTH SPEECH BOUNCE!) ====================
  const talkOpen = clamp(talk, 0, 1) * 18;
  ctx.save();
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const mm = P.mouthMode;
  if (mm === 'grin') {
    const h = 48 + talkOpen * 0.7;
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.moveTo(184, 354); ctx.lineTo(328, 354);
    ctx.quadraticCurveTo(324, 354 + h, 256, 354 + h);
    ctx.quadraticCurveTo(188, 354 + h, 184, 354);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (mm === 'laugh') {
    ctx.fillStyle = MOUTH_DK;
    ctx.beginPath();
    ctx.moveTo(174, 352); ctx.lineTo(338, 352);
    ctx.quadraticCurveTo(332, 424 + talkOpen * 0.4, 256, 424 + talkOpen * 0.4);
    ctx.quadraticCurveTo(180, 424 + talkOpen * 0.4, 174, 352);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = WHITE; ctx.fillRect(194, 355, 124, 18);
    ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(256, 404, 42, 16, 0, 0, Math.PI * 2); ctx.fill();
  } else if (mm === 'smirk') {
    ctx.beginPath();
    ctx.moveTo(212, 362);
    ctx.quadraticCurveTo(268, 376 + talkOpen * 0.5, 326, 338);
    ctx.stroke();
  } else if (mm === 'grit') {
    ctx.fillStyle = WHITE;
    ctx.beginPath(); ctx.roundRect(196, 344, 120, 46, 16); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(202, 367); ctx.lineTo(310, 367); ctx.stroke();
    for (const gx of [228, 256, 284]) { ctx.beginPath(); ctx.moveTo(gx, 348); ctx.lineTo(gx, 386); ctx.stroke(); }
  } else if (mm === 'jawdrop') {
    const jh = 104 + Math.sin(t * 24) * 5;
    ctx.fillStyle = MOUTH_DK;
    ctx.beginPath(); ctx.roundRect(202, 330, 108, jh, 34); ctx.fill(); ctx.stroke();
    ctx.fillStyle = WHITE; ctx.fillRect(218, 335, 76, 18);
    ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(256, 410, 34, 18, 0, 0, Math.PI * 2); ctx.fill();
  } else if (mm === 'o_shock') {
    ctx.fillStyle = MOUTH_DK;
    ctx.beginPath(); ctx.ellipse(256, 372, 34, 38 + talkOpen * 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(256, 388, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
  } else if (mm === 'frown') {
    ctx.beginPath(); ctx.arc(256, 396, 44, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else {
    if (talkOpen > 5) {
      ctx.fillStyle = MOUTH_DK;
      ctx.beginPath(); ctx.ellipse(256, 366, 36, 10 + talkOpen * 0.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(256, 344, 46, Math.PI * 0.16, Math.PI * 0.84); ctx.stroke();
    }
  }
  ctx.restore();

  // ==================== ANIMATED SWEAT DROPS ====================
  if (P.sweat > 0.05) {
    const slide = ((t * 44 + phaseOffset * 18) % 28);
    drawSweat(ctx, 412, 188 + slide, 1.05, P.sweat);
    if (expr === 'panic' || expr === 'horror') drawSweat(ctx, 100, 202 + (28 - slide) * 0.6, 0.88, P.sweat);
  }
}
