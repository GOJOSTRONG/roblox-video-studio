// ============================================================================
// CahBoo-Grade 18-Expression Roblox-Anime Face & Word-Synced Lip-Sync Engine
// ============================================================================
// 100% pure deterministic f(t) Canvas2D renderer (`512x512`, `flipY = false`).
//   - 18 expressive comic faces (dot-eye shock, animated waterfall tears,
//     > < strain, ^ ^ joy, smug half-lid, furious grit, sparkle pride, etc.)
//   - Automatic syllable-synced talking mouth visemes driven by vo-words.json
//     (`closed`, `small_o`, `mid_e`, `wide_a_tongue`, `grit_f`, `wavy_whine`)
//     — strictly ZERO ugly static plain black oval stickers!
//   - Natural periodic blinking + animated flowing blue tear waterfalls +
//     sliding forehead sweatdrops + pulsing anime anger cross-vein!
// ============================================================================

import * as THREE from 'three';

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);

const INK = '#14111d';
const WHITE = '#fdfeff';
const MOUTH_DK = '#3d1522';
const TONGUE = '#f06378';
const SWEAT = '#6ed8ff';
const TEAR_A = 'rgba(98, 214, 255, 0.92)';
const TEAR_B = 'rgba(218, 248, 255, 0.95)';

export const COMIC_FACE_STYLES = {
  gary: {
    skin: '#f6cca8',
    irisTop: '#164c9e',
    irisMid: '#2d96f6',
    irisBot: '#82e4ff',
    browCol: '#8b5e22',
    lashes: false,
    blush: 'rgba(248, 128, 142, 0.38)',
  },
  mira: {
    skin: '#f8d4b8',
    irisTop: '#146b54',
    irisMid: '#2ec48c',
    irisBot: '#98ffd4',
    browCol: '#70301a',
    lashes: true,
    blush: 'rgba(252, 132, 158, 0.42)',
  },
  briggs: {
    skin: '#f0c4a0',
    irisTop: '#4e1692',
    irisMid: '#9a46f0',
    irisBot: '#e0a2ff',
    browCol: '#241c38',
    lashes: false,
    blush: 'rgba(240, 120, 134, 0.28)',
  },
  mermer: {
    skin: '#f2c4a0',
    irisTop: '#7a3a12',
    irisMid: '#d67e28',
    irisBot: '#ffcf76',
    browCol: '#562e18',
    lashes: false,
    blush: 'rgba(248, 132, 132, 0.36)',
  },
  clara: {
    skin: '#f8d4b8',
    irisTop: '#1c5e4c',
    irisMid: '#36a882',
    irisBot: '#a4f4d4',
    browCol: '#742c1a',
    lashes: true,
    blush: 'rgba(250, 136, 154, 0.36)',
  },
  tom: {
    skin: '#eec29e',
    irisTop: '#3e281a',
    irisMid: '#7c563a',
    irisBot: '#c69e74',
    browCol: '#4a3a30',
    lashes: false,
    blush: 'rgba(236, 128, 124, 0.24)',
  },
  pearl: {
    skin: '#f5d4bc',
    irisTop: '#4c2c5e',
    irisMid: '#8a569e',
    irisBot: '#d6a8e8',
    browCol: '#563c62',
    lashes: true,
    blush: 'rgba(248, 140, 162, 0.34)',
  },
};

/**
 * Evaluate zero-oval, zero-sad-curve stylized Roblox-anime talking viseme for `speakerId`.
 * Returns: 'closed' | 'smile_bar' | 'wide_grin' | 'grit_teeth'
 * (Strictly ZERO `small_o` or round dark oval mouths!)
 */
export function evalLipSyncViseme(t, words, speakerId) {
  if (!Array.isArray(words) || words.length === 0) return 'closed';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (speakerId && w.speaker && w.speaker !== speakerId) continue;
    if (t >= w.start - 0.015 && t <= w.end + 0.02) {
      const dur = Math.max(0.06, w.end - w.start);
      const u = clamp((t - w.start) / dur, 0, 1);
      if (u < 0.08 || u > 0.92) return 'closed';
      const txt = (w.word || '').toLowerCase().replace(/[^a-z]/g, '');
      const segs = Math.max(1, Math.min(3, Math.round(txt.length / 3.4)));
      const idx = Math.min(segs - 1, Math.floor(u * segs));
      const subU = (u * segs) - idx;
      if (subU > 0.84) return 'closed';
      const ch = txt[Math.min(txt.length - 1, Math.floor((idx / segs) * txt.length))] || 'a';
      if ('fvszkxct'.includes(ch)) return 'grit_teeth';
      if ('ae'.includes(ch) || txt.includes('ha') || txt.includes('wa') || txt.includes('no')) return 'wide_grin';
      return 'smile_bar';
    }
  }
  return 'closed';
}

function drawFourStar(ctx, cx, cy, rOut, rIn, col, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? rOut : rIn;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawSweatdrop(ctx, x, y, sc = 1.0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.bezierCurveTo(20, -4, 22, 22, 0, 26);
  ctx.bezierCurveTo(-22, 22, -20, -4, 0, -32);
  ctx.closePath();
  ctx.fillStyle = SWEAT;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(-5, 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAngerVein(ctx, x, y, pulse = 1.0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = '#d9263a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(sx * 24, sy * 6);
    ctx.quadraticCurveTo(sx * 6, sy * 6, sx * 6, sy * 24);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWaterfallTears(ctx, cx, eyeY, t, side) {
  ctx.save();
  // Streaming ribbon pouring down from under eye to cheek bottom!
  const sway = Math.sin(t * 18.0 + side * 1.4) * 5;
  const g = ctx.createLinearGradient(cx, eyeY + 18, cx, 495);
  g.addColorStop(0, TEAR_B);
  g.addColorStop(0.25, TEAR_A);
  g.addColorStop(1, 'rgba(84, 198, 255, 0.72)');

  ctx.beginPath();
  ctx.moveTo(cx - 28, eyeY + 20);
  ctx.bezierCurveTo(cx - 34 + sway, eyeY + 90, cx - 38 - sway, 410, cx - 30 + sway, 496);
  ctx.lineTo(cx + 30 + sway, 496);
  ctx.bezierCurveTo(cx + 38 - sway, 410, cx + 34 + sway, eyeY + 90, cx + 28, eyeY + 20);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();

  // Animated falling white water highlight streaks
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const prog = ((t * 2.8 + k * 0.25 + (side > 0 ? 0.12 : 0)) % 1.0);
    const sy0 = eyeY + 26 + prog * 200;
    const ox = (k % 2 === 0 ? -10 : 12);
    ctx.beginPath();
    ctx.moveTo(cx + ox, sy0);
    ctx.lineTo(cx + ox + sway * 0.3, sy0 + 28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAnimeEye(ctx, cx, cy, st, mode, t, side, lookX = 0, lookY = 0, blink = false) {
  ctx.save();
  ctx.translate(cx, cy);

  if (blink || mode === 'sad_closed' || mode === 'sleep_closed') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = mode === 'sleep_closed' ? 9 : 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, 4);
    ctx.quadraticCurveTo(0, mode === 'sleep_closed' ? 22 : (mode === 'sad_closed' ? 18 : 10), 42, 4);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (mode === 'joy_arc') {
    // Crisp ^ ^ cartoon joy eyes!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, 16);
    ctx.quadraticCurveTo(0, -34, 42, 16);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (mode === 'strain_x') {
    // Bold > < comic wince / crying squeeze!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const dir = side < 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(-dir * 34, -26);
    ctx.lineTo(dir * 26, 0);
    ctx.lineTo(-dir * 34, 26);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (mode === 'dizzy') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.beginPath();
    const spin = t * 8.0 * side;
    for (let a = 0; a < Math.PI * 5.2; a += 0.22) {
      const r = a * 2.8;
      const px = Math.cos(a + spin) * r;
      const py = Math.sin(a + spin) * r;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (mode === 'dot_shock') {
    // CahBoo signature wide white cartoon sclera + tiny trembling dot pupil!
    const jx = Math.sin(t * 58 + side) * 2.5;
    const jy = Math.cos(t * 49 + side) * 2.5;
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(jx + lookX * 8, jy + lookY * 6, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.arc(jx - 3.5 + lookX * 8, jy - 3.5 + lookY * 6, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Standard rich multi-tone illustrated Roblox-anime eye!
  const rW = (mode === 'wide' || mode === 'glisten') ? 47 : 44;
  const rH = (mode === 'half_lid' || mode === 'squint' || mode === 'tired') ? 34 : ((mode === 'wide' || mode === 'glisten') ? 51 : 48);

  // Sclera clip path
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, rW, rH, 0, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();
  ctx.clip();

  // Multi-tone iris gradient
  const ix = lookX * 12;
  const iy = lookY * 8 + (mode === 'half_lid' || mode === 'tired' ? 5 : 2);
  const irW = mode === 'glare' ? 28 : 32;
  const irH = mode === 'glare' ? 32 : 36;
  const ig = ctx.createLinearGradient(ix, iy - irH, ix, iy + irH);
  ig.addColorStop(0, st.irisTop);
  ig.addColorStop(0.55, st.irisMid);
  ig.addColorStop(1, st.irisBot);
  ctx.fillStyle = ig;
  ctx.beginPath();
  ctx.ellipse(ix, iy, irW, irH, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deep pupil
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(ix, iy - 1, irW * 0.44, irH * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp glossy anime catchlights (top-left big + lower-right glint)
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.arc(ix - 11, iy - 14, mode === 'wonder' ? 12 : 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ix + 11, iy + 12, mode === 'wonder' ? 7 : 5, 0, Math.PI * 2);
  ctx.fill();

  if (mode === 'sparkle' || mode === 'wonder') {
    drawFourStar(ctx, ix + (mode === 'wonder' ? 10 : 0), iy + (mode === 'wonder' ? -8 : 2), mode === 'wonder' ? 12 : 18, 4, '#fff8c8', t * 2.2);
  }

  // Translucent glistening lower-lid tear shimmer for heartbroken / quiet_hurt drama!
  if (mode === 'glisten' || mode === 'quiet_hurt') {
    const shimmer = 0.65 + 0.35 * Math.sin(t * 4.5 + side);
    ctx.fillStyle = `rgba(186, 236, 255, ${(mode === 'glisten' ? 0.72 : 0.42) * shimmer})`;
    ctx.beginPath();
    ctx.ellipse(0, rH * 0.72, rW * 0.85, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 255, 255, ${(mode === 'glisten' ? 0.90 : 0.60) * shimmer})`;
    ctx.beginPath();
    ctx.arc(-14, rH * 0.60, 5.5, 0, Math.PI * 2);
    ctx.arc(16, rH * 0.64, 4.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Smug / Deadpan / Glare / Tired upper eyelid mask (skin color!)
  if (mode === 'half_lid' || mode === 'deadpan' || mode === 'glare' || mode === 'squint' || mode === 'tired') {
    ctx.fillStyle = st.skin;
    ctx.beginPath();
    ctx.moveTo(-60, -60);
    ctx.lineTo(60, -60);
    if (mode === 'glare') {
      ctx.lineTo(60, side < 0 ? -4 : -22);
      ctx.lineTo(-60, side < 0 ? -22 : -4);
    } else if (mode === 'tired') {
      ctx.lineTo(60, -11);
      ctx.lineTo(-60, -11);
    } else if (mode === 'deadpan') {
      ctx.lineTo(60, -10);
      ctx.lineTo(-60, -10);
    } else {
      ctx.lineTo(60, -8);
      ctx.lineTo(-60, -8);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle weary lower-eye shadow on tired_distracted parents
  if (mode === 'tired') {
    ctx.strokeStyle = 'rgba(92, 66, 86, 0.34)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 12, rW * 0.78, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
  }

  // Bold upper & lower lash outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = st.lashes ? 11 : 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(0, 0, rW, rH, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  if (st.lashes) {
    // Winged outer lash flick for Mira!
    const sx = side < 0 ? -1 : 1;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(sx * (rW - 2), -10);
    ctx.lineTo(sx * (rW + 15), -22);
    ctx.stroke();
  }

  // Sharp eyelid crease for smug / deadpan / glare
  if (mode === 'half_lid' || mode === 'deadpan' || mode === 'glare' || mode === 'squint' || mode === 'tired') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = mode === 'tired' ? 7 : 8;
    ctx.beginPath();
    if (mode === 'glare') {
      ctx.moveTo(-rW, side < 0 ? -22 : -4);
      ctx.lineTo(rW, side < 0 ? -4 : -22);
    } else {
      ctx.moveTo(-rW, mode === 'tired' ? -11 : -9);
      ctx.lineTo(rW, mode === 'tired' ? -11 : -9);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawStylizedMouth(ctx, expr, viseme, t) {
  // Mouth centered around (256, 362) — STRICT ZERO-OVAL & ZERO-SAD-CURVE LAW!
  // Uses ONLY classic crisp Roblox-anime mouths:
  //   - Clean lifted ink lines (smiles, smirks, comic squiggles)
  //   - Crisp white-filled cartoon grin/teeth bars (zero dark round oval blobs!)
  //   - Sharp-cornered wide flat-top anime speech/laugh wedge (3:1 ratio, warm pink+white!)
  ctx.save();
  ctx.translate(256, 362);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const isTenderSad = expr === 'quiet_hurt' || expr === 'heartbroken_realize' || expr === 'sleep_tear' || expr === 'tired_distracted';
  const isCrying = expr === 'crying_waterfall' || expr === 'sad_closed';
  const isShock = expr === 'shock_dot_eyes' || expr === 'panic_sweat';
  const isFierce = expr === 'furious_grit' || expr === 'battle_roar' || expr === 'strain_x_eyes';
  const activeMode = viseme !== 'closed' ? `talk_${viseme}` : expr;

  // 0. Understated tender dramatic mouth (quiet hurt / heartbroken / tired / sleeping — strictly ZERO oval!)
  if (isTenderSad) {
    if (viseme !== 'closed') {
      // Soft understated narrow white speaking bar (gentle realistic dialogue, never manic wide grin or dark hole!)
      const halfW = viseme === 'wide_grin' ? 40 : 34;
      const botY = viseme === 'wide_grin' ? 16 : 12;
      ctx.beginPath();
      ctx.moveTo(-halfW, -6);
      ctx.quadraticCurveTo(0, -1, halfW, -6);
      ctx.quadraticCurveTo(halfW * 0.80, botY, 0, botY + 2);
      ctx.quadraticCurveTo(-halfW * 0.80, botY, -halfW, -6);
      ctx.closePath();
      ctx.fillStyle = WHITE;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.stroke();
    } else if (expr === 'tired_distracted') {
      // Calm tired flat neutral line
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-28, 6);
      ctx.quadraticCurveTo(0, 8, 28, 6);
      ctx.stroke();
    } else if (expr === 'sleep_tear') {
      // Soft quiet sleeping lip line
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(-22, 10);
      ctx.quadraticCurveTo(0, 5, 22, 10);
      ctx.stroke();
    } else {
      // Gentle quiet heartbreak line (`quiet_hurt` / `heartbroken_realize`)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-30, 12);
      ctx.quadraticCurveTo(0, 2, 30, 12);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 1. Shocked / Panic Talking or Holding: crisp trembling wide comic wavy line / jagged teeth (ZERO dark oval!)
  if (isShock) {
    const j = Math.sin(t * 48) * 3;
    if (viseme !== 'closed') {
      // Crisp wide startled white teeth box (rounded rectangle with slight wavy tremble, NOT an oval!)
      ctx.beginPath();
      ctx.moveTo(-48, -10 + j);
      ctx.lineTo(48, -10 - j);
      ctx.lineTo(44, 22 - j);
      ctx.lineTo(-44, 22 + j);
      ctx.closePath();
      ctx.fillStyle = WHITE;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-42, 6); ctx.lineTo(42, 6);
      ctx.stroke();
    } else {
      // Classic Roblox/CahBoo trembling shock squiggle!
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-44, 4 + j);
      ctx.quadraticCurveTo(-22, -10 - j, 0, 4 + j);
      ctx.quadraticCurveTo(22, 18 - j, 44, 4 + j);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 2. Crying Waterfall (Mira): wide comic wailing teeth bar or crisp crying squiggle (ZERO tiny black oval!)
  if (isCrying) {
    if (expr === 'sad_closed' && viseme === 'closed') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(-36, 12);
      ctx.quadraticCurveTo(0, -4, 36, 12);
      ctx.stroke();
      ctx.restore();
      return;
    }
    // Classic CahBoo comical crying wail box (wide crisp flat-bottom trapezoid w/ white top & bottom teeth!)
    const h = viseme === 'wide_grin' ? 38 : (viseme === 'closed' ? 24 : 32);
    ctx.beginPath();
    ctx.moveTo(-46, 12);
    ctx.lineTo(-34, -h * 0.55);
    ctx.lineTo(34, -h * 0.55);
    ctx.lineTo(46, 12);
    ctx.lineTo(36, h * 0.55);
    ctx.lineTo(-36, h * 0.55);
    ctx.closePath();
    ctx.fillStyle = '#a8364e';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = WHITE;
    ctx.fillRect(-48, -h * 0.60, 96, 11);
    ctx.fillRect(-48, h * 0.55 - 9, 96, 11);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 3. Fierce Clenched White Teeth Bar (CahBoo signature `so one day` / angry talking syllables — ZERO oval!)
  if (activeMode === 'talk_grit_teeth' || isFierce) {
    const h = (isFierce && viseme === 'wide_grin') ? 32 : 24;
    ctx.beginPath();
    ctx.moveTo(-54, -12);
    ctx.quadraticCurveTo(0, -4, 54, -12);
    ctx.lineTo(48, h * 0.65);
    ctx.quadraticCurveTo(0, h, -48, h * 0.65);
    ctx.closePath();
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-46, h * 0.16);
    ctx.lineTo(46, h * 0.16);
    for (const tx of [-22, 0, 22]) {
      ctx.moveTo(tx, -8);
      ctx.lineTo(tx, h * 0.78);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 4. Clean Wide White Cartoon Smile Bar (Primary soft talking syllable — replaces old small_o oval!)
  if (activeMode === 'talk_smile_bar' || activeMode === 'evil_grin' || activeMode === 'proud_sparkle' || activeMode === 'joy_closed_eyes' || activeMode === 'forced_photo_smile') {
    const halfW = 52;
    const botY = 22;
    ctx.beginPath();
    ctx.moveTo(-halfW, -12);
    ctx.quadraticCurveTo(0, -2, halfW, -12);
    ctx.quadraticCurveTo(halfW * 0.78, botY, 0, botY + 4);
    ctx.quadraticCurveTo(-halfW * 0.78, botY, -halfW, -12);
    ctx.closePath();
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();
    // Crisp lifted smile corner ticks!
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-halfW - 6, -16); ctx.lineTo(-halfW + 4, -10);
    ctx.moveTo(halfW + 6, -16);  ctx.lineTo(halfW - 4, -10);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 5. Sharp-Cornered Wide Flat-Top Anime Speech/Laugh Wedge (3:1 wide smile — bright warm pink & white, ZERO oval!)
  if (activeMode === 'talk_wide_grin') {
    const halfW = 58;
    const openH = 34;
    ctx.beginPath();
    ctx.moveTo(-halfW, -14);
    ctx.quadraticCurveTo(0, -4, halfW, -14);
    ctx.lineTo(halfW - 10, openH * 0.62);
    ctx.quadraticCurveTo(0, openH + 4, -(halfW - 10), openH * 0.62);
    ctx.closePath();
    ctx.fillStyle = '#9c2c42';
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Bright upper white teeth strip
    ctx.fillStyle = WHITE;
    ctx.fillRect(-halfW, -16, halfW * 2, 16);
    // Bright warm coral-pink lower tongue fill (stays light & lively, never a black hole!)
    ctx.fillStyle = '#f57e92';
    ctx.fillRect(-halfW, 12, halfW * 2, openH);
    ctx.restore();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.stroke();
    // Crisp lifted corner smile flicks
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-halfW - 6, -18); ctx.lineTo(-halfW + 2, -13);
    ctx.moveTo(halfW + 6, -18);  ctx.lineTo(halfW - 2, -13);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (activeMode === 'awkward_wavy' || activeMode === 'dizzy_spiral') {
    // Wavy "~" cartoon mouth!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-44, 6);
    ctx.quadraticCurveTo(-22, -12, 0, 6);
    ctx.quadraticCurveTo(22, 24, 44, 4);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (activeMode === 'smug_half_lid' || activeMode === 'determined_glare' || activeMode === 'suspicious_squint') {
    // Confident asymmetric smirk!
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-40, 10);
    ctx.quadraticCurveTo(8, 16, 46, -12);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (activeMode === 'deadpan_bored' || activeMode === 'sad_closed') {
    // Flat / gentle frown line
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-36, activeMode === 'sad_closed' ? 14 : 6);
    ctx.quadraticCurveTo(0, activeMode === 'sad_closed' ? -4 : 6, 36, activeMode === 'sad_closed' ? 14 : 6);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Default warm confident anime smile ('happy_smile', 'shy_blush', etc.)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-44, -2);
  ctx.quadraticCurveTo(0, 30, 44, -2);
  ctx.stroke();
  ctx.restore();
}

function drawEyebrows(ctx, expr, st, t) {
  ctx.save();
  ctx.strokeStyle = st.browCol || INK;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';

  const drawPair = (yOut, yIn, curve = 0) => {
    // Left brow
    ctx.beginPath();
    ctx.moveTo(126, yOut);
    ctx.quadraticCurveTo(176, (yOut + yIn) * 0.5 + curve, 224, yIn);
    ctx.stroke();
    // Right brow
    ctx.beginPath();
    ctx.moveTo(386, yOut);
    ctx.quadraticCurveTo(336, (yOut + yIn) * 0.5 + curve, 288, yIn);
    ctx.stroke();
  };

  switch (expr) {
    case 'furious_grit':
    case 'battle_roar':
    case 'determined_glare':
      drawPair(166, 204, -4);
      break;
    case 'smug_half_lid':
    case 'evil_grin':
      // Asymmetric cocky brow raise!
      ctx.beginPath();
      ctx.moveTo(126, 178); ctx.quadraticCurveTo(176, 168, 222, 192);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(386, 164); ctx.quadraticCurveTo(336, 152, 290, 176);
      ctx.stroke();
      break;
    case 'shock_dot_eyes':
    case 'panic_sweat':
      drawPair(158, 148, -14);
      break;
    case 'crying_waterfall':
    case 'sad_closed':
    case 'awkward_wavy':
    case 'quiet_hurt':
    case 'heartbroken_realize':
    case 'sleep_tear':
      drawPair(194, 162, -6);
      break;
    case 'tired_distracted':
      drawPair(184, 180, -4);
      break;
    case 'forced_photo_smile':
      drawPair(170, 164, -14);
      break;
    case 'hopeful_wonder':
      drawPair(174, 168, -14);
      break;
    case 'deadpan_bored':
    case 'suspicious_squint':
      drawPair(182, 186, 0);
      break;
    default:
      drawPair(180, 176, -12);
      break;
  }
  ctx.restore();
}

/**
 * Draw full 512x512 expressive CahBoo Roblox-anime face onto `ctx`.
 */
export function drawComicFace(ctx, charKey, expr, t, opts = {}) {
  const st = COMIC_FACE_STYLES[charKey] || COMIC_FACE_STYLES.gary;
  const lookX = opts.lookX ?? 0;
  const lookY = opts.lookY ?? 0;
  const viseme = opts.viseme || 'closed';
  const blinkPhase = opts.blinkPhase ?? 0;

  // 1. Clean skin fill (keeps beveled sides & corners pure skin!)
  ctx.fillStyle = st.skin;
  ctx.fillRect(0, 0, 512, 512);

  // Warm subtle cheek depth radial gradient
  const fg = ctx.createRadialGradient(256, 270, 50, 256, 270, 250);
  fg.addColorStop(0, 'rgba(255, 250, 240, 0.14)');
  fg.addColorStop(1, 'rgba(180, 110, 80, 0.08)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 0, 512, 512);

  // 2. Soft anime blush ovals
  const blushAlpha = (expr === 'shy_blush' || expr === 'joy_closed_eyes' || expr === 'crying_waterfall' || expr === 'proud_sparkle') ? 1.0 : 0.55;
  ctx.save();
  ctx.globalAlpha = blushAlpha;
  ctx.fillStyle = st.blush;
  ctx.beginPath(); ctx.ellipse(142, 314, 34, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(370, 314, 34, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 3. Animated waterfall tears behind eyes if crying!
  if (expr === 'crying_waterfall') {
    drawWaterfallTears(ctx, 174, 248, t, -1);
    drawWaterfallTears(ctx, 338, 248, t, 1);
  }

  // 4. Deterministic natural periodic blink (disabled on shock/crying/joy/strain/roar/sleeping/forced photo smile)
  const noBlink = ['shock_dot_eyes', 'panic_sweat', 'crying_waterfall', 'joy_closed_eyes', 'strain_x_eyes', 'dizzy_spiral', 'battle_roar', 'sleep_tear', 'forced_photo_smile'].includes(expr);
  const blinkCycle = (t + blinkPhase) % 3.6;
  const isBlinking = !noBlink && blinkCycle > 3.44 && blinkCycle < 3.56;

  // Map expression -> eye drawing mode
  let eyeMode = 'normal';
  if (expr === 'shock_dot_eyes' || expr === 'panic_sweat') eyeMode = 'dot_shock';
  else if (expr === 'crying_waterfall' || expr === 'strain_x_eyes') eyeMode = 'strain_x';
  else if (expr === 'joy_closed_eyes') eyeMode = 'joy_arc';
  else if (expr === 'proud_sparkle') eyeMode = 'sparkle';
  else if (expr === 'hopeful_wonder') eyeMode = 'wonder';
  else if (expr === 'heartbroken_realize') eyeMode = 'glisten';
  else if (expr === 'quiet_hurt') eyeMode = 'quiet_hurt';
  else if (expr === 'tired_distracted') eyeMode = 'tired';
  else if (expr === 'sleep_tear') eyeMode = 'sleep_closed';
  else if (expr === 'smug_half_lid' || expr === 'evil_grin') eyeMode = 'half_lid';
  else if (expr === 'deadpan_bored') eyeMode = 'deadpan';
  else if (expr === 'suspicious_squint') eyeMode = 'squint';
  else if (expr === 'furious_grit' || expr === 'battle_roar' || expr === 'determined_glare') eyeMode = 'glare';
  else if (expr === 'dizzy_spiral') eyeMode = 'dizzy';
  else if (expr === 'sad_closed') eyeMode = 'sad_closed';

  drawAnimeEye(ctx, 174, 252, st, eyeMode, t, -1, lookX, lookY, isBlinking);
  drawAnimeEye(ctx, 338, 252, st, eyeMode, t, 1, lookX, lookY, isBlinking);

  // Delicate single translucent crystal tear on cheek for heartbreaking moonlight sleep & Dad's realization!
  if (expr === 'sleep_tear' || expr === 'heartbroken_realize') {
    const tx = expr === 'sleep_tear' ? 352 : 344;
    const ty = expr === 'sleep_tear' ? 304 : 298 + Math.sin(t * 2.2) * 3;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.bezierCurveTo(11, -1, 11, 13, 0, 15);
    ctx.bezierCurveTo(-11, 13, -11, -1, 0, -16);
    ctx.closePath();
    ctx.fillStyle = 'rgba(176, 232, 255, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(92, 162, 212, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath();
    ctx.arc(-3, 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. Expressive bold brows (clean classic Roblox-anime face — zero stray nose slash!)
  drawEyebrows(ctx, expr, st, t);

  // 6. Stylized Talking / Expression Mouth!
  drawStylizedMouth(ctx, expr, viseme, t);

  // 7. Animated Sweatdrops & Anger Vein accents
  if (expr === 'panic_sweat' || expr === 'awkward_wavy' || expr === 'shock_dot_eyes') {
    const dropSlide = ((t * 1.4) % 1.0) * 18;
    drawSweatdrop(ctx, 412, 168 + dropSlide, 0.92);
  }
  if (expr === 'furious_grit' || expr === 'battle_roar') {
    const pulse = 1.0 + Math.sin(t * 22.0) * 0.14;
    drawAngerVein(ctx, 408, 164, pulse);
  }
}

/**
 * Bind a live 512x512 CanvasTexture directly onto a character's `*_HeadMesh`!
 */
export function attachComicFaceController(rig, charKey, blinkPhase = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  if (rig.headMesh && rig.headMesh.material) {
    const mat = rig.headMesh.material.clone();
    mat.map = tex;
    mat.roughness = 0.44;
    mat.metalness = 0.0;
    mat.needsUpdate = true;
    rig.headMesh.material = mat;
  }

  return {
    canvas,
    tex,
    update(expr, t, opts = {}) {
      drawComicFace(ctx, charKey, expr, t, { ...opts, blinkPhase });
      tex.needsUpdate = true;
    },
    dispose() {
      tex.dispose();
    },
  };
}
