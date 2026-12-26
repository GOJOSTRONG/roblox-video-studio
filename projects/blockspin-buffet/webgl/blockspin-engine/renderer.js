/**
 * Professional Minimalist BlockSpin Canvas Renderer (v2 — Zero Neon Border Containers!)
 * Uses authentic GOJOSTRONG/Tetris-Battle-APK glossy block geometry & particles
 * styled with sleek frosted-glass wells, hairline 1px edges, and clean editorial typography.
 */
import { SHAPES, COLORS, ID_TO_COLOR } from './engine.js';

const gridCache = new Map();
const blockCache = new Map();

function makeOff(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function drawPlayfieldGrid(ctx, width, height, cellSize, cols = 10, rows = 20, isDanger = false) {
  const key = `${width}_${height}_${cellSize}_${cols}_${rows}_${isDanger ? 1 : 0}`;
  let cached = gridCache.get(key);
  if (!cached) {
    const off = makeOff(width, height);
    const g = off.getContext('2d');
    g.fillStyle = '#0f131d';
    g.fillRect(0, 0, width, height);
    g.fillStyle = '#141926';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r + c) % 2 === 0) g.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.04)';
    for (let c = 1; c < cols; c++) g.fillRect(c * cellSize, 0, 1, height);
    for (let r = 1; r < rows; r++) g.fillRect(0, r * cellSize, width, 1);
    g.fillStyle = isDanger ? 'rgba(255,68,78,0.85)' : 'rgba(255,255,255,0.12)';
    g.fillRect(0, cellSize * 2, width, isDanger ? 2 : 1);
    cached = off;
    gridCache.set(key, off);
  }
  ctx.drawImage(cached, 0, 0);
}

function paintGlossyBlock(ctx, x, y, s, color) {
  const b = Math.max(2, Math.round(s * 0.14));
  ctx.fillStyle = '#090d16';
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fillRect(x + 1, y + 1, s - 2, b);
  ctx.fillRect(x + 1, y + 1 + b, b, s - 2 - b);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(x + 1, y + s - 1 - b, s - 2, b);
  ctx.fillRect(x + s - 1 - b, y + 1, b, s - 2 - b);
  const ix = x + 1 + b, iy = y + 1 + b, isz = s - 2 - b * 2;
  if (isz > 2) {
    ctx.fillStyle = color;
    ctx.fillRect(ix, iy, isz, isz);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(ix + 1, iy + 1, Math.max(2, Math.floor(isz * 0.62)), Math.max(2, Math.floor(isz * 0.34)));
  }
}

export function drawGlossyBlock(ctx, x, y, s, color) {
  const key = `b_${color}_${s}`;
  let cached = blockCache.get(key);
  if (!cached) {
    const off = makeOff(s, s);
    paintGlossyBlock(off.getContext('2d'), 0, 0, s, color);
    cached = off;
    blockCache.set(key, off);
  }
  ctx.drawImage(cached, x, y);
}

export function drawGarbageBlock(ctx, x, y, s) {
  const key = `g_${s}`;
  let cached = blockCache.get(key);
  if (!cached) {
    const off = makeOff(s, s);
    const g = off.getContext('2d');
    paintGlossyBlock(g, 0, 0, s, '#6d778c');
    const r = Math.max(2, Math.floor(s * 0.17));
    g.fillStyle = '#242b3a';
    g.fillRect(r, r, 3, 3);
    g.fillRect(s - r - 3, r, 3, 3);
    g.fillRect(r, s - r - 3, 3, 3);
    g.fillRect(s - r - 3, s - r - 3, 3, 3);
    cached = off;
    blockCache.set(key, off);
  }
  ctx.drawImage(cached, x, y);
}

export function drawGlossyGhostBlock(ctx, x, y, s, color) {
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.15;
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.globalAlpha = a * 0.72;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
  ctx.globalAlpha = a;
}

export function drawMiniPiece(ctx, type, cx, cy, s) {
  if (!type || !SHAPES[type]) return;
  const cells = SHAPES[type][0];
  let minR = 9, maxR = -9, minC = 9, maxC = -9;
  for (const [r, c] of cells) {
    if (r < minR) minR = r; if (r > maxR) maxR = r;
    if (c < minC) minC = c; if (c > maxC) maxC = c;
  }
  const w = (maxC - minC + 1) * s;
  const h = (maxR - minR + 1) * s;
  const ox = Math.round(cx - w / 2);
  const oy = Math.round(cy - h / 2);
  for (const [r, c] of cells) {
    drawGlossyBlock(ctx, ox + (c - minC) * s, oy + (r - minR) * s, s, COLORS[type]);
  }
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Container-Less Editorial Esports Playfield Renderer:
 *   - Clean floating player name & US dollar amount (ZERO boxed containers!)
 *   - Sleek translucent well with hairline 1px glass edge (ZERO heavy neon borders!)
 *   - Minimalist vertical garbage gauge & open floating NEXT column
 */
export function drawBlockSpinBoard(ctx, snap, simTime, opts) {
  const {
    x, y, cellSize, accent = '#58d5ff', label = 'GARY',
    subBadge = '', dollarStr = '$0', showNext = true,
    showGarbage = true, isSlowMoFocus = false, shakeX = 0, shakeY = 0,
  } = opts;

  const bw = cellSize * 10;
  const bh = cellSize * 20;
  const meterW = showGarbage ? Math.max(9, Math.round(cellSize * 0.28)) : 0;
  const nextW = showNext ? Math.max(52, Math.round(cellSize * 2.10)) : 0;
  const headerH = 54;
  const wellX = meterW ? meterW + 8 : 0;
  const wellY = headerH;
  const cardW = wellX + bw + (nextW ? 10 + nextW : 0);
  const cardH = headerH + bh;

  ctx.save();
  ctx.translate(x + shakeX, y + shakeY);

  // --- CLEAN CONTAINER-LESS EDITORIAL HEADER (NO BOX, CRISP READABILITY ON LIGHT OR DARK!) ---
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;

  const isCompact = cellSize < 30;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(wellX + 6, isCompact ? 16 : 17, isCompact ? 4 : 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `800 ${isCompact ? 15 : 22}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(10,14,24,0.88)'; ctx.lineWidth = isCompact ? 3.5 : 4.5;
  ctx.strokeText(label, wellX + (isCompact ? 15 : 18), isCompact ? 16 : 18);
  ctx.fillStyle = '#f5f8ff';
  ctx.fillText(label, wellX + (isCompact ? 15 : 18), isCompact ? 16 : 18);

  if (subBadge && !isCompact) {
    ctx.font = '700 13px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.strokeStyle = 'rgba(10,14,24,0.82)'; ctx.lineWidth = 3.5;
    ctx.strokeText(subBadge, wellX + 18, 38);
    ctx.fillStyle = 'rgba(230, 238, 255, 0.92)';
    ctx.fillText(subBadge, wellX + 18, 38);
  }

  ctx.font = `900 ${isCompact ? 16 : 26}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'right';
  ctx.strokeStyle = 'rgba(10,14,24,0.88)'; ctx.lineWidth = isCompact ? 3.5 : 4.5;
  ctx.strokeText(dollarStr, wellX + bw, isCompact ? 38 : 24);
  const isSadPrize = dollarStr === '$0' || /CRACKER|CARROT|CRUST|HUNGRY|DISHES|NO FOOD/i.test(dollarStr);
  ctx.fillStyle = isSadPrize ? '#ffffff' : '#ffd858';
  ctx.fillText(dollarStr, wellX + bw, isCompact ? 38 : 24);
  ctx.restore();

  // Thin minimal hairline separator under header
  ctx.fillStyle = isSlowMoFocus ? accent : 'rgba(255,255,255,0.16)';
  ctx.fillRect(wellX, headerH - 6, bw, isSlowMoFocus ? 2 : 1);

  // --- SLEEK MINIMALIST VERTICAL GARBAGE BAR (NO HEAVY FRAME) ---
  if (showGarbage) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    drawRoundedRect(ctx, 0, wellY, meterW, bh, 4);
    ctx.fill();
    const segH = bh / 20;
    for (let r = 1; r <= 20; r++) {
      if (r <= snap.inc) {
        const sy = wellY + bh - r * segH + 1;
        ctx.fillStyle = r <= 3 ? '#f5c542' : (r <= 7 ? '#ff7d3b' : '#ff384f');
        ctx.fillRect(1, sy, meterW - 2, segH - 1.5);
      }
    }
    if (snap.inc > 0) {
      ctx.font = '800 14px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillStyle = '#ff4b5e';
      ctx.fillText(`+${snap.inc}`, meterW / 2, wellY - 4);
    }
  }

  // --- FROSTED PLAYFIELD WELL (HAIRLINE 1PX GLASS EDGE, ZERO NEON BOX!) ---
  ctx.save();
  ctx.translate(wellX, wellY);

  // Subtle ambient shadow behind well
  ctx.save();
  ctx.shadowColor = isSlowMoFocus ? 'rgba(88,213,255,0.38)' : 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = isSlowMoFocus ? 26 : 18;
  ctx.fillStyle = '#0f131d';
  drawRoundedRect(ctx, 0, 0, bw, bh, 8);
  ctx.fill();
  ctx.restore();

  // Clip well corners cleanly
  ctx.save();
  drawRoundedRect(ctx, 0, 0, bw, bh, 8);
  ctx.clip();

  drawPlayfieldGrid(ctx, bw, bh, cellSize, 10, 20, snap.danger);

  const rows = snap.grid.split('|');
  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    for (let c = 0; c < line.length; c++) {
      const id = line.charCodeAt(c) - 48;
      if (id === 8) drawGarbageBlock(ctx, c * cellSize, r * cellSize, cellSize);
      else if (id >= 1 && id <= 7) drawGlossyBlock(ctx, c * cellSize, r * cellSize, cellSize, ID_TO_COLOR[id]);
    }
  }

  if (snap.piece && !snap.over) {
    const [pType, px, py, rot] = snap.piece;
    const cells = SHAPES[pType][rot];
    const col = COLORS[pType];
    for (const [dr, dc] of cells) {
      const gy = snap.ghostY + dr, gx = px + dc;
      if (gy >= 0 && gy < 20) drawGlossyGhostBlock(ctx, gx * cellSize, gy * cellSize, cellSize, col);
    }
    for (const [dr, dc] of cells) {
      const by = py + dr, bx = px + dc;
      if (by >= 0 && by < 20) drawGlossyBlock(ctx, bx * cellSize, by * cellSize, cellSize, col);
    }
  }

  // Line-clear flash beams & deterministic explosion particles
  if (snap.clearFx) {
    const dt = simTime - snap.clearFx.t;
    if (dt >= 0 && dt < 0.55) {
      const p = dt / 0.55;
      const beamAlpha = dt < 0.30 ? Math.sin((1 - dt / 0.30) * Math.PI) : 0;
      for (const row of snap.clearFx.rows) {
        const ry = row * cellSize;
        if (beamAlpha > 0) {
          ctx.save();
          ctx.fillStyle = snap.clearFx.color;
          ctx.globalAlpha = beamAlpha * 0.45;
          ctx.fillRect(0, ry - 1, bw, cellSize + 2);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = beamAlpha * 0.92;
          const beamW = bw * Math.min(1, (dt / 0.30) * 1.9);
          ctx.fillRect((bw - beamW) / 2, ry + 3, beamW, cellSize - 6);
          ctx.restore();
        }
        for (let i = 0; i < 10; i++) {
          const sx0 = (i + 0.5) * (bw / 10);
          const ang = ((i * 73 + row * 31) % 360) * Math.PI / 180;
          const spd = 70 + ((i * 29) % 90);
          const pxp = sx0 + Math.cos(ang) * spd * dt;
          const pyp = ry + cellSize * 0.5 + Math.sin(ang) * spd * dt + 220 * dt * dt;
          const sz = Math.max(3, (1 - p) * 9);
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p);
          ctx.fillStyle = i % 2 === 0 ? '#ffffff' : snap.clearFx.color;
          ctx.fillRect(pxp - sz / 2, pyp - sz / 2, sz, sz);
          ctx.restore();
        }
      }
    }
  }

  // Subtle refined danger glow at top edge
  if (snap.danger && !snap.over) {
    const pulse = 0.28 + 0.32 * Math.abs(Math.sin(simTime * 10));
    const dg = ctx.createLinearGradient(0, 0, 0, cellSize * 4);
    dg.addColorStop(0, `rgba(255, 45, 65, ${pulse.toFixed(2)})`);
    dg.addColorStop(1, 'rgba(255, 45, 65, 0)');
    ctx.fillStyle = dg;
    ctx.fillRect(0, 0, bw, cellSize * 4);
  }

  // Clean Floating Action Banner (T-SPIN DOUBLE, B2B QUAD, COMBO — zero box!)
  if (snap.banner) {
    const dt = simTime - snap.banner.t;
    if (dt >= 0 && dt < 1.15) {
      const prog = dt / 1.15;
      const alpha = prog > 0.72 ? (1 - prog) / 0.28 : 1;
      const sc = prog < 0.14 ? 0.76 + (prog / 0.14) * 0.32 : 1.08 - (prog - 0.14) * 0.08;
      ctx.save();
      ctx.translate(bw / 2, bh * 0.36 - prog * 26);
      ctx.scale(sc, sc);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.font = 'italic 900 28px "Trebuchet MS", sans-serif';
      ctx.strokeStyle = 'rgba(8,12,24,0.92)'; ctx.lineWidth = 7;
      ctx.strokeText(snap.banner.text, 0, -10);
      ctx.fillStyle = snap.banner.color || '#ffd700';
      ctx.fillText(snap.banner.text, 0, -10);
      if (snap.banner.subtext) {
        ctx.font = '800 17px "Trebuchet MS", sans-serif';
        ctx.strokeStyle = 'rgba(8,12,24,0.92)'; ctx.lineWidth = 4.5;
        ctx.strokeText(snap.banner.subtext, 0, 17);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(snap.banner.subtext, 0, 17);
      }
      ctx.restore();
    }
  }

  // Clean K.O. Editorial Stamp Overlay (no chunky border!)
  if (snap.over) {
    ctx.fillStyle = 'rgba(10, 12, 20, 0.62)';
    ctx.fillRect(0, 0, bw, bh);
    ctx.save();
    ctx.translate(bw / 2, bh / 2);
    ctx.rotate(-0.10);
    ctx.font = 'italic 900 68px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#090c14'; ctx.lineWidth = 12;
    ctx.strokeText('K.O.', 0, 0);
    ctx.fillStyle = '#ff384f';
    ctx.fillText('K.O.', 0, 0);
    ctx.restore();
  }
  ctx.restore(); // end clip

  // Refined 1px glass edge stroke
  ctx.strokeStyle = snap.over
    ? 'rgba(255,56,79,0.65)'
    : (isSlowMoFocus ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.14)');
  ctx.lineWidth = isSlowMoFocus ? 2 : 1.25;
  drawRoundedRect(ctx, 0, 0, bw, bh, 8);
  ctx.stroke();

  ctx.restore(); // end well

  // --- FLOATING CONTAINER-LESS NEXT PIECES & SENT METRIC ---
  if (showNext) {
    const nx = wellX + bw + 10;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(210, 224, 248, 0.52)';
    ctx.fillText('NEXT', nx + nextW / 2, wellY + 14);
    const ms = Math.max(9, Math.floor(cellSize * 0.40));
    for (let i = 0; i < Math.min(3, snap.next.length); i++) {
      drawMiniPiece(ctx, snap.next[i], nx + nextW / 2, wellY + 50 + i * 54, i === 0 ? ms + 2 : ms);
    }
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(210, 224, 248, 0.48)';
    ctx.fillText('SENT', nx + nextW / 2, wellY + 236);
    ctx.font = '900 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText(`+${snap.sent}`, nx + nextW / 2, wellY + 260);
    ctx.restore();
  }

  ctx.restore();
  return { cardW, cardH, wellCenterX: x + wellX + bw / 2, wellCenterY: y + wellY + bh / 2 };
}
