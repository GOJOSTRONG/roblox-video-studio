// ============================================================================
// ANIME SOLO-LEVELING HOLOGRAPHIC GRADIENT SYSTEM UI ENGINE (High-DPI 2D -> 3D)
// ============================================================================
// Replaces ugly flat dark boxes with animated gradient color-changing Rank HUDs:
//   - Chamfered hexagonal-cut translucent cyber glass + neon glow borders
//   - Multi-stop animated color gradients per rank:
//       S (Crimson -> Solar Gold -> White), A (Amber -> Gold), B (Violet -> Magenta),
//       C (Azure -> Electric Cyan -> Ice), D (Emerald -> Mint), E (Slate -> Silver + Locked),
//       REVOKED (Flashing Crimson Glitch), UNMEASURABLE (Blazing Gold -> White -> Cyan Shatter!)
//   - 4 glowing L-shaped corner tech brackets, scanline circuit accents, animated power bars,
//     rolling +48,000 CR vs +40 CR payout terminals, and glowing 05:30 / 11:42 / 11:47 clocks!
// ============================================================================
import * as THREE from 'three';
import { createHoloPanelMaterial } from './shaders.js';

export const RANK_PALETTES = {
  S: { stops: ['#ff1e56', '#ffb800', '#fff7c2'], glow: '#ff8a2b', border: '#ff5266', tag: 'SOVEREIGN', fill: 1.00, mana: '10,000+ MANA' },
  A: { stops: ['#ff6b00', '#ffe14d', '#fffbeb'], glow: '#ffd43b', border: '#ffba24', tag: 'ELITE',     fill: 0.86, mana: '3,500+ MANA' },
  B: { stops: ['#7c3aed', '#e879f9', '#fdf4ff'], glow: '#d946ef', border: '#c084fc', tag: 'VANGUARD',  fill: 0.70, mana: '1,200+ MANA' },
  C: { stops: ['#0284c7', '#22d3ee', '#ecfeff'], glow: '#22d3ee', border: '#38e8ff', tag: 'SQUAD LEADER', fill: 0.54, mana: '340 MANA' },
  D: { stops: ['#059669', '#34d399', '#ecfdf5'], glow: '#34d399', border: '#34d399', tag: 'SUPPORT',   fill: 0.34, mana: '85 MANA' },
  E: { stops: ['#64748b', '#cbd5e1', '#94a3b8'], glow: '#6498b8', border: '#7aa8c8', tag: 'PORTER',    fill: 0.08, mana: '12 MANA' },
};

function chamferPath(ctx, x, y, w, h, cut = 28) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
}

function drawTechBrackets(ctx, x, y, w, h, color, len = 46, lw = 7) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.lineWidth = lw;
  ctx.lineCap = 'square';
  const corners = [
    [[x, y + len], [x, y], [x + len, y]],
    [[x + w - len, y], [x + w, y], [x + w, y + len]],
    [[x, y + h - len], [x, y + h], [x + len, y + h]],
    [[x + w - len, y + h], [x + w, y + h], [x + w, y + h - len]],
  ];
  for (const pts of corners) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.stroke();
  }
  ctx.restore();
}

function makeGrad(ctx, x0, y0, x1, y1, stops, shift = 0) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  const s0 = stops[0], s1 = stops[1], s2 = stops[2] || stops[1];
  const mid = 0.5 + 0.18 * Math.sin(shift);
  g.addColorStop(0.0, s0);
  g.addColorStop(Math.max(0.15, Math.min(0.85, mid)), s1);
  g.addColorStop(1.0, s2);
  return g;
}

function drawHoloFrame(ctx, W, H, paletteStops, glowCol, t, tintBg = ['rgba(6,14,32,0.88)', 'rgba(14,28,58,0.82)', 'rgba(5,10,24,0.90)']) {
  ctx.clearRect(0, 0, W, H);
  const pad = 28;
  const x = pad, y = pad, w = W - pad * 2, h = H - pad * 2;

  // Translucent cyber glass fill
  ctx.save();
  chamferPath(ctx, x, y, w, h, 34);
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, tintBg[0]);
  bg.addColorStop(0.5, tintBg[1]);
  bg.addColorStop(1, tintBg[2]);
  ctx.fillStyle = bg;
  ctx.fill();

  // Clip inner decorative sheen & fine circuit grid
  ctx.clip();
  ctx.strokeStyle = glowCol + '22';
  ctx.lineWidth = 2;
  for (let gx = x; gx < x + w; gx += 48) {
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
  }
  for (let gy = y; gy < y + h; gy += 36) {
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
  }
  // Animated glass highlight band
  const sweepX = x - 200 + ((t * 280) % (w + 500));
  const sheen = ctx.createLinearGradient(sweepX, y, sweepX + 180, y + h);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.11)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Glowing animated gradient outer frame
  ctx.save();
  chamferPath(ctx, x, y, w, h, 34);
  ctx.strokeStyle = makeGrad(ctx, x, y, x + w, y + h, paletteStops, t * 2.4);
  ctx.shadowColor = glowCol;
  ctx.shadowBlur = 24;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();

  drawTechBrackets(ctx, x - 6, y - 6, w + 12, h + 12, glowCol, 52, 7);
  return { x, y, w, h };
}

/**
 * Create a live-updatable 3D Holographic Panel Mesh backed by a Canvas2D renderer.
 */
function makeDynamicPanel(width3D, height3D, cw, ch, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const mat = createHoloPanelMaterial(tex);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width3D, height3D), mat);
  mesh.userData.ignoreSightline = true;
  mesh.renderOrder = 10;

  let lastKey = '';
  const update = (t, extra = {}) => {
    mat.uniforms.uTime.value = t;
    mat.uniforms.uGlitch.value = extra.glitch || 0;
    mat.uniforms.uOpacity.value = extra.opacity !== undefined ? extra.opacity : 1.0;
    mat.uniforms.uGlow.value = extra.glow !== undefined ? extra.glow : 1.18;
    // Redraw canvas smoothly (~15fps or on state change) for zero overhead + silky gradient sweeps
    const qt = Math.floor(t * 15);
    const key = `${qt}_${extra.state || ''}_${extra.val || ''}_${extra.crack || 0}`;
    if (key !== lastKey) {
      lastKey = key;
      drawFn(ctx, cw, ch, t, extra);
      tex.needsUpdate = true;
    }
  };
  // Initial draw
  drawFn(ctx, cw, ch, 0, {});
  tex.needsUpdate = true;
  return { mesh, mat, update };
}

// ----------------------------------------------------------------------------
// 1. RANK STATUS CARD (Gary RANK E, Briggs RANK C, B-Rank Awakening, REVOKED!)
// ----------------------------------------------------------------------------
export function createRankStatusPanel(rankKey, opts = {}) {
  const w3 = opts.width || 3.4;
  const h3 = opts.height || 1.7;
  const pal = RANK_PALETTES[rankKey] || RANK_PALETTES.E;

  return makeDynamicPanel(w3, h3, 1024, 512, (ctx, W, H, t, extra) => {
    const isRevoked = extra.state === 'revoked';
    const isOverride = extra.state === 'override';
    const stops = (isRevoked || isOverride) ? ['#ff1a40', '#ff6b4a', '#ffd0d8'] : pal.stops;
    const glow = (isRevoked || isOverride) ? '#ff2248' : pal.glow;
    const tint = (isRevoked || isOverride)
      ? ['rgba(36,6,14,0.92)', 'rgba(64,12,24,0.88)', 'rgba(22,4,10,0.94)']
      : ['rgba(6,14,32,0.88)', 'rgba(14,28,58,0.82)', 'rgba(5,10,24,0.90)'];

    const { x, y, w, h } = drawHoloFrame(ctx, W, H, stops, glow, t, tint);

    // Header strip
    ctx.save();
    chamferPath(ctx, x + 24, y + 20, w - 48, 62, 12);
    ctx.fillStyle = (isRevoked || isOverride) ? 'rgba(220,24,56,0.34)' : 'rgba(24,52,96,0.48)';
    ctx.fill();
    ctx.font = '900 28px "Arial Black", "Lilita One", sans-serif';
    ctx.fillStyle = (isRevoked || isOverride) ? '#ffb4be' : '#cbeaff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(
      isOverride ? '⚠  SIGNAL OVERRIDE  //  TRANSFER' : (isRevoked ? '⚠  GUILD ALERT  //  TERMINATED' : '◆  HUNTER SYSTEM  //  STATUS'),
      x + 44, y + 52
    );

    // Status pill right
    const pillW = 215, pillH = 42, px = x + w - pillW - 36, py = y + 30;
    chamferPath(ctx, px, py, pillW, pillH, 10);
    const pillGrad = ctx.createLinearGradient(px, py, px + pillW, py);
    if (isRevoked || isOverride || opts.locked) {
      pillGrad.addColorStop(0, '#dc2638'); pillGrad.addColorStop(1, '#991b24');
    } else {
      pillGrad.addColorStop(0, stops[0]); pillGrad.addColorStop(1, stops[1]);
    }
    ctx.fillStyle = pillGrad;
    ctx.fill();
    ctx.font = '900 24px "Arial Black", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(
      isOverride ? 'LOCKED IN' : (isRevoked ? 'REVOKED' : (opts.locked ? 'LOCKED' : 'ACTIVE VIP')),
      px + pillW / 2, py + pillH / 2 + 1
    );
    ctx.restore();

    // Left beveled Rank Emblem Box
    const ex = x + 32, ey = y + 104, ew = 250, eh = h - 134;
    ctx.save();
    chamferPath(ctx, ex, ey, ew, eh, 22);
    ctx.fillStyle = 'rgba(8,14,28,0.84)';
    ctx.fill();
    ctx.strokeStyle = makeGrad(ctx, ex, ey, ex, ey + eh, stops, t * 2.8);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 20;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.font = '800 24px "Arial Black", sans-serif';
    ctx.fillStyle = '#94b8d8';
    ctx.textAlign = 'center';
    ctx.fillText('RANK TIER', ex + ew / 2, ey + 36);

    // Giant Color-Gradient Rank Letter
    ctx.font = '215px "Lilita One", "Arial Black", Impact, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#060a14';
    ctx.strokeText(rankKey, ex + ew / 2, ey + eh * 0.60);
    ctx.fillStyle = makeGrad(ctx, ex, ey + 55, ex, ey + eh - 15, stops, t * 3.0);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
    ctx.fillText(rankKey, ex + ew / 2, ey + eh * 0.60);
    ctx.restore();

    // Right column: Gradient Role Title + Mana Readout + Animated Gradient Bar
    const rx = ex + ew + 38;
    const rw = w - (rx - x) - 36;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const titleTxt = isOverride ? 'CAPSULE LOCKED' : (isRevoked ? 'CONTRACT REVOKED' : (opts.title || `${rankKey}-RANK ${pal.tag}`));
    ctx.font = '60px "Lilita One", "Arial Black", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#050811';
    ctx.strokeText(titleTxt, rx, ey + 52);
    ctx.fillStyle = makeGrad(ctx, rx, ey + 20, rx + rw, ey + 80, stops, t * 2.5);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;
    ctx.fillText(titleTxt, rx, ey + 52);

    ctx.shadowBlur = 0;
    ctx.font = '900 36px "Arial Black", sans-serif';
    ctx.fillStyle = isRevoked ? '#ff8fa3' : '#e2f2ff';
    const powerLine = isOverride ? 'REALITY TRANSFER ACTIVE' : (isRevoked ? 'GUILD STATUS: TERMINATED' : (opts.powerText || `GATE MANA : ${pal.mana}`));
    ctx.fillText(powerLine, rx, ey + 132);

    // Glowing Gradient Power Bar
    const bx = rx, by = ey + 186, bw = rw, bh = 38;
    chamferPath(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = 'rgba(14,24,44,0.92)';
    ctx.fill();
    ctx.strokeStyle = glow + '88';
    ctx.lineWidth = 3;
    ctx.stroke();

    const fillPct = isRevoked ? 0.0 : (isOverride ? 0.96 : (opts.fill !== undefined ? opts.fill : pal.fill));
    if (fillPct > 0.01) {
      ctx.save();
      chamferPath(ctx, bx + 4, by + 4, Math.max(24, (bw - 8) * fillPct), bh - 8, 7);
      ctx.fillStyle = makeGrad(ctx, bx, by, bx + bw, by, stops, t * 3.5);
      ctx.shadowColor = glow;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.restore();
    }

    ctx.font = '700 22px monospace';
    ctx.fillStyle = isRevoked ? '#ff6b80' : '#8cb4d8';
    ctx.fillText(
      opts.sub || (opts.locked ? 'SENSOR: GATE MANA ONLY  •  PERMANENT LOCK' : 'GUILD CLEARANCE VERIFIED  •  CORE BONUS'),
      rx, ey + 264
    );
    ctx.restore();
  });
}

// ----------------------------------------------------------------------------
// 2. FULL COLOR-CHANGING GRADIENT RANK LADDER (S -> A -> B -> C -> D -> E)
// ----------------------------------------------------------------------------
export function createRankLadderPanel(w3 = 4.6, h3 = 7.4) {
  return makeDynamicPanel(w3, h3, 768, 1240, (ctx, W, H, t) => {
    const { x, y, w, h } = drawHoloFrame(ctx, W, H, ['#ff2a5f', '#ffe14d', '#22d3ee'], '#38bdf8', t);

    // Header
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '46px "Lilita One", "Arial Black", sans-serif';
    ctx.fillStyle = makeGrad(ctx, x + 60, y + 30, x + w - 60, y + 80, ['#ffe14d', '#ffffff', '#22d3ee'], t * 2.2);
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 18;
    ctx.fillText('HUNTER RANK HIERARCHY', W / 2, y + 60);
    ctx.restore();

    const tiers = ['S', 'A', 'B', 'C', 'D', 'E'];
    const rowH = 158, gap = 18, topY = y + 114;
    tiers.forEach((rk, i) => {
      const pal = RANK_PALETTES[rk];
      const ry = topY + i * (rowH + gap);
      const rx = x + 28, rw = w - 56;

      ctx.save();
      chamferPath(ctx, rx, ry, rw, rowH, 20);
      ctx.fillStyle = rk === 'E' ? 'rgba(18,24,38,0.88)' : 'rgba(12,24,46,0.84)';
      ctx.fill();
      ctx.strokeStyle = makeGrad(ctx, rx, ry, rx + rw, ry, pal.stops, t * 2.6 + i * 0.7);
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = rk === 'E' ? 8 : 18;
      ctx.lineWidth = rk === 'S' ? 5 : 4;
      ctx.stroke();

      // Left vertical glowing accent bar
      ctx.fillStyle = makeGrad(ctx, rx, ry, rx, ry + rowH, pal.stops, t * 3.0 + i);
      ctx.fillRect(rx + 18, ry + 20, 14, rowH - 40);

      // Giant gradient rank letter
      ctx.font = '126px "Lilita One", "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#060a14';
      ctx.strokeText(rk, rx + 104, ry + rowH * 0.54);
      ctx.fillStyle = makeGrad(ctx, rx + 50, ry + 15, rx + 150, ry + rowH - 15, pal.stops, t * 3.2 + i);
      ctx.fillText(rk, rx + 104, ry + rowH * 0.54);

      // Role name in matching rank gradient
      ctx.shadowBlur = 10;
      ctx.textAlign = 'left';
      ctx.font = '50px "Lilita One", "Arial Black", sans-serif';
      ctx.fillStyle = makeGrad(ctx, rx + 184, ry, rx + rw - 30, ry, pal.stops, t * 2.4 + i);
      ctx.fillText(pal.tag, rx + 184, ry + 48);

      // Power level & gradient fill bar
      ctx.shadowBlur = 0;
      ctx.font = '800 24px monospace';
      ctx.fillStyle = rk === 'E' ? '#ff7c8e' : '#c6e4ff';
      ctx.fillText(rk === 'E' ? 'POWER: 12  [LOCKED]' : pal.mana, rx + 184, ry + 92);

      const bx = rx + 184, by = ry + 114, bw = rw - 216, bh = 22;
      chamferPath(ctx, bx, by, bw, bh, 6);
      ctx.fillStyle = 'rgba(22,34,54,0.92)';
      ctx.fill();
      chamferPath(ctx, bx + 2, by + 2, Math.max(18, (bw - 4) * pal.fill), bh - 4, 5);
      ctx.fillStyle = makeGrad(ctx, bx, by, bx + bw, by, pal.stops, t * 3.5 + i);
      ctx.fill();
      ctx.restore();
    });
  });
}

// ----------------------------------------------------------------------------
// 3. CLIMAX SHATTERED AWAKENING PANEL: ERROR // RANK UNMEASURABLE!
// ----------------------------------------------------------------------------
export function createUnmeasurablePanel(w3 = 3.8, h3 = 1.95) {
  return makeDynamicPanel(w3, h3, 1024, 520, (ctx, W, H, t) => {
    const stops = ['#ff2a5f', '#ffe14d', '#22d3ee'];
    const { x, y, w, h } = drawHoloFrame(
      ctx, W, H, stops, '#ffe14d', t,
      ['rgba(26,10,20,0.93)', 'rgba(38,16,32,0.88)', 'rgba(10,18,34,0.93)']
    );

    // Flashing Crimson Critical Header
    ctx.save();
    chamferPath(ctx, x + 26, y + 22, w - 52, 68, 12);
    const hGrad = ctx.createLinearGradient(x + 26, y, x + w - 26, y);
    hGrad.addColorStop(0, '#ff1e56');
    hGrad.addColorStop(0.5, '#b91c34');
    hGrad.addColorStop(1, '#ff7b29');
    ctx.fillStyle = hGrad;
    ctx.shadowColor = '#ff2a5f';
    ctx.shadowBlur = 22;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.font = '900 32px "Arial Black", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚠  SYSTEM OVERRIDE  //  CRITICAL ERROR  ⚠', W / 2, y + 56);
    ctx.restore();

    // Blazing Animated Solar-Gold -> Pure White -> Hyper Cyan UNMEASURABLE Title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '112px "Lilita One", "Arial Black", Impact, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#120810';
    ctx.strokeText('UNMEASURABLE', W / 2, y + 206);
    ctx.fillStyle = makeGrad(ctx, x + 60, y + 140, x + w - 60, y + 260, ['#ffb800', '#ffffff', '#22d3ee'], t * 5.0);
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 32;
    ctx.fillText('UNMEASURABLE', W / 2, y + 206);

    ctx.shadowBlur = 12;
    ctx.shadowColor = '#22d3ee';
    ctx.font = '900 34px "Arial Black", sans-serif';
    ctx.fillStyle = '#fff0a8';
    ctx.fillText('RANK: [ ??? ]   •   ENERGY: OVERFLOW', W / 2, y + 306);

    // Overflowing Rainbow-Gold Bar
    const bx = x + 56, by = y + 356, bw = w - 112, bh = 42;
    chamferPath(ctx, bx, by, bw, bh, 12);
    ctx.fillStyle = makeGrad(ctx, bx, by, bx + bw, by, ['#ff2a5f', '#ffe14d', '#22d3ee'], t * 6.0);
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 24;
    ctx.fill();

    // Crack lightning fracture lines slashing diagonally across the panel
    ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W * 0.48, y + 10);
    ctx.lineTo(W * 0.44, y + 140);
    ctx.lineTo(W * 0.52, y + 240);
    ctx.lineTo(W * 0.47, y + h - 10);
    ctx.stroke();
    ctx.restore();
  });
}

// ----------------------------------------------------------------------------
// 4. PAYOUT TERMINAL DISPLAY (+48,000 CR Gold vs +40 CR Dim Porter Screen)
// ----------------------------------------------------------------------------
export function createPayoutPanel(isRich, w3 = 3.2, h3 = 1.7) {
  const stops = isRich ? ['#ff8c00', '#ffe14d', '#fff8cc'] : ['#64748b', '#94a3b8', '#cbd5e1'];
  const glow = isRich ? '#ffd43b' : '#7090b0';
  return makeDynamicPanel(w3, h3, 840, 440, (ctx, W, H, t, extra) => {
    const { x, y, w, h } = drawHoloFrame(ctx, W, H, stops, glow, t);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 28px "Arial Black", sans-serif';
    ctx.fillStyle = isRich ? '#ffe89c' : '#94b0cc';
    ctx.fillText(isRich ? '◆  CORE EXCHANGE  //  VIP C-RANK' : '◆  PORTER WINDOW  //  E-RANK', W / 2, y + 58);

    const prog = extra.val !== undefined ? extra.val : 1.0;
    const amt = isRich ? Math.round(48000 * prog).toLocaleString() : '40';
    ctx.font = '118px "Lilita One", "Arial Black", sans-serif';
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#060a14';
    ctx.strokeText(`+${amt} CR`, W / 2, y + h * 0.54);
    ctx.fillStyle = makeGrad(ctx, x + 60, y + 120, x + w - 60, y + 260, stops, t * 3.0);
    ctx.shadowColor = glow;
    ctx.shadowBlur = isRich ? 28 : 10;
    ctx.fillText(`+${amt} CR`, W / 2, y + h * 0.54);

    ctx.shadowBlur = 0;
    ctx.font = '800 26px monospace';
    ctx.fillStyle = isRich ? '#ffd858' : '#7c94ae';
    ctx.fillText(isRich ? 'STATUS: INSTANT TRANSFER COMPLETE' : 'DAILY WAGE: MINIMUM TIER', W / 2, y + h - 56);
    ctx.restore();
  });
}

// ----------------------------------------------------------------------------
// 5. GLOWING DIGITAL WALL CLOCK (05:30, 11:42, 11:46 -> 11:47)
// ----------------------------------------------------------------------------
export function createNeonClockPanel(w3 = 2.6, h3 = 1.2) {
  return makeDynamicPanel(w3, h3, 640, 290, (ctx, W, H, t, extra) => {
    const label = extra.state || '11:42';
    const isRed = label === '05:30';
    const stops = isRed ? ['#ff3858', '#ff8548', '#ffd8a8'] : ['#0284c7', '#22d3ee', '#e0f7ff'];
    const glow = isRed ? '#ff4460' : '#22d3ee';
    const { x, y, w, h } = drawHoloFrame(ctx, W, H, stops, glow, t);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '142px "Lilita One", "Arial Black", monospace';
    ctx.fillStyle = makeGrad(ctx, x + 40, y + 40, x + w - 40, y + h - 40, stops, t * 2.0);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 26;
    ctx.fillText(label, W / 2, H / 2 + 6);
    ctx.restore();
  });
}
