/**
 * Authentic BlockSpin Canvas Renderer
 * Ported directly from GOJOSTRONG/Tetris-Battle-APK (blockRenderer.ts & renderEffects.ts)
 * with deterministic particle bursts, flying garbage attack bolts, and slow-mo neon styling.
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
    g.fillStyle = '#141a29';
    g.fillRect(0, 0, width, height);
    g.fillStyle = '#1a2236';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r + c) % 2 === 0) g.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.06)';
    for (let c = 1; c < cols; c++) g.fillRect(c * cellSize, 0, 1, height);
    for (let r = 1; r < rows; r++) g.fillRect(0, r * cellSize, width, 1);
    g.fillStyle = isDanger ? 'rgba(255,55,48,0.92)' : 'rgba(255,75,75,0.34)';
    g.fillRect(0, cellSize * 2, width, isDanger ? 3 : 1.5);
    cached = off;
    gridCache.set(key, off);
  }
  ctx.drawImage(cached, 0, 0);
}

function paintGlossyBlock(ctx, x, y, s, color) {
  const b = Math.max(2, Math.round(s * 0.14));
  ctx.fillStyle = '#0b101e';
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.54)';
  ctx.fillRect(x + 1, y + 1, s - 2, b);
  ctx.fillRect(x + 1, y + 1 + b, b, s - 2 - b);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(x + 1, y + s - 1 - b, s - 2, b);
  ctx.fillRect(x + s - 1 - b, y + 1, b, s - 2 - b);
  const ix = x + 1 + b, iy = y + 1 + b, isz = s - 2 - b * 2;
  if (isz > 2) {
    ctx.fillStyle = color;
    ctx.fillRect(ix, iy, isz, isz);
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.fillRect(ix + 1, iy + 1, Math.max(2, Math.floor(isz * 0.65)), Math.max(2, Math.floor(isz * 0.36)));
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
    paintGlossyBlock(g, 0, 0, s, '#737f96');
    const r = Math.max(2, Math.floor(s * 0.17));
    g.fillStyle = '#252d3e';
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
  ctx.globalAlpha = a * 0.18;
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.globalAlpha = a * 0.85;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
  ctx.globalAlpha = a * 0.45;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 3, y + 3, Math.max(2, Math.floor(s * 0.28)), 2);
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
 * Render one complete BlockSpin playfield card (Hold/Next, 20-row Garbage Meter,
 * Glossy 10x20 Well, Ghost Piece, Line-Clear Beams + Deterministic Explosion Particles,
 * Combo/T-Spin Banners, Danger Glow, and K.O. Stamp).
 */
export function drawBlockSpinBoard(ctx, snap, simTime, opts) {
  const {
    x, y, cellSize, accent = '#00f5ff', label = 'GARY',
    subBadge = '', dollarStr = '$0.01', showNext = true,
    showGarbage = true, isSlowMoFocus = false, shakeX = 0, shakeY = 0,
  } = opts;

  const bw = cellSize * 10;
  const bh = cellSize * 20;
  const meterW = showGarbage ? Math.max(12, Math.round(cellSize * 0.44)) : 0;
  const nextW = showNext ? Math.max(54, Math.round(cellSize * 2.25)) : 0;
  const pad = 10;
  const headerH = 54;
  const cardW = pad + meterW + (meterW ? 6 : 0) + bw + (nextW ? 8 + nextW : 0) + pad;
  const cardH = headerH + bh + pad + 10;

  ctx.save();
  ctx.translate(x + shakeX, y + shakeY);

  // Outer card neobrutalist glass frame
  ctx.fillStyle = isSlowMoFocus ? 'rgba(10, 22, 46, 0.96)' : 'rgba(12, 16, 30, 0.92)';
  drawRoundedRect(ctx, 0, 0, cardW, cardH, 16);
  ctx.fill();
  ctx.lineWidth = isSlowMoFocus ? 4.5 : 3;
  ctx.strokeStyle = snap.over ? '#ff2a55' : (snap.danger ? '#ff5533' : accent);
  ctx.stroke();

  // Header bar: Player name + Dollar counter
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  drawRoundedRect(ctx, 6, 6, cardW - 12, headerH - 8, 10);
  ctx.fill();

  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.fillText(label, 16, 23);

  if (subBadge) {
    ctx.font = '800 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#dbe7ff';
    ctx.fillText(subBadge, 16, 42);
  }

  ctx.font = '900 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4cff8f';
  ctx.fillText(dollarStr, cardW - 16, 30);

  const wellX = pad + (meterW ? meterW + 6 : 0);
  const wellY = headerH + 2;

  // Vertical 20-row Garbage Meter Tube (Facebook Tetris Battle style!)
  if (showGarbage) {
    const mx = pad;
    ctx.fillStyle = '#0b0f1b';
    drawRoundedRect(ctx, mx, wellY, meterW, bh, 5);
    ctx.fill();
    ctx.strokeStyle = snap.inc > 0 ? '#ff3b30' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const segH = bh / 20;
    for (let r = 1; r <= 20; r++) {
      const sy = wellY + bh - r * segH + 1;
      if (r <= snap.inc) {
        ctx.fillStyle = r <= 3 ? '#ffd034' : (r <= 7 ? '#ff7b24' : '#ff2344');
        ctx.fillRect(mx + 2, sy, meterW - 4, segH - 2);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(mx + 2, sy, meterW - 4, segH - 2);
      }
    }
    if (snap.inc > 0) {
      ctx.fillStyle = '#ff2344';
      drawRoundedRect(ctx, mx - 4, wellY - 2, meterW + 8, 22, 6);
      ctx.fill();
      ctx.font = '900 13px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`+${snap.inc}`, mx + meterW / 2, wellY + 9);
    }
  }

  // Playfield Well
  ctx.save();
  ctx.translate(wellX, wellY);
  drawPlayfieldGrid(ctx, bw, bh, cellSize, 10, 20, snap.danger);

  // Locked blocks
  const rows = snap.grid.split('|');
  for (let r = 0; r < rows.length; r++) {
    const line = rows[r];
    for (let c = 0; c < line.length; c++) {
      const id = line.charCodeAt(c) - 48;
      if (id === 8) drawGarbageBlock(ctx, c * cellSize, r * cellSize, cellSize);
      else if (id >= 1 && id <= 7) drawGlossyBlock(ctx, c * cellSize, r * cellSize, cellSize, ID_TO_COLOR[id]);
    }
  }

  // Active piece + Ghost piece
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

  // Line-clear flash beams & deterministic explosion particles!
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
          ctx.globalAlpha = beamAlpha * 0.55;
          ctx.fillRect(0, ry - 2, bw, cellSize + 4);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = beamAlpha * 0.95;
          const beamW = bw * Math.min(1, (dt / 0.30) * 1.9);
          ctx.fillRect((bw - beamW) / 2, ry + 3, beamW, cellSize - 6);
          ctx.restore();
        }
        // Deterministic shattered sparkle squares
        for (let i = 0; i < 10; i++) {
          const sx0 = (i + 0.5) * (bw / 10);
          const ang = ((i * 73 + row * 31) % 360) * Math.PI / 180;
          const spd = 70 + ((i * 29) % 90);
          const pxp = sx0 + Math.cos(ang) * spd * dt;
          const pyp = ry + cellSize * 0.5 + Math.sin(ang) * spd * dt + 220 * dt * dt;
          const sz = Math.max(3, (1 - p) * 10);
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p);
          ctx.fillStyle = i % 2 === 0 ? '#ffffff' : snap.clearFx.color;
          ctx.fillRect(pxp - sz / 2, pyp - sz / 2, sz, sz);
          ctx.restore();
        }
      }
    }
  }

  // Danger flashing border
  if (snap.danger && !snap.over) {
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(simTime * 11));
    ctx.strokeStyle = `rgba(255, 45, 65, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, bw - 4, bh - 4);
  }

  // Action & Combo Banner (T-SPIN DOUBLE, QUAD!, BACK-TO-BACK!)
  if (snap.banner) {
    const dt = simTime - snap.banner.t;
    if (dt >= 0 && dt < 1.15) {
      const prog = dt / 1.15;
      const alpha = prog > 0.72 ? (1 - prog) / 0.28 : 1;
      const sc = prog < 0.14 ? 0.72 + (prog / 0.14) * 0.36 : 1.08 - (prog - 0.14) * 0.08;
      ctx.save();
      ctx.translate(bw / 2, bh * 0.36 - prog * 28);
      ctx.scale(sc, sc);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.font = 'italic 900 28px "Trebuchet MS", sans-serif';
      ctx.strokeStyle = '#081024'; ctx.lineWidth = 8;
      ctx.strokeText(snap.banner.text, 0, -10);
      ctx.fillStyle = snap.banner.color || '#ffd700';
      ctx.fillText(snap.banner.text, 0, -10);
      if (snap.banner.subtext) {
        ctx.font = '900 18px "Trebuchet MS", sans-serif';
        ctx.strokeStyle = '#081024'; ctx.lineWidth = 5;
        ctx.strokeText(snap.banner.subtext, 0, 17);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(snap.banner.subtext, 0, 17);
      }
      ctx.restore();
    }
  }

  // K.O. Stamp Overlay!
  if (snap.over) {
    ctx.fillStyle = 'rgba(12, 8, 20, 0.56)';
    ctx.fillRect(0, 0, bw, bh);
    ctx.save();
    ctx.translate(bw / 2, bh / 2);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#ff1744';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    drawRoundedRect(ctx, -84, -42, 168, 84, 16);
    ctx.fill(); ctx.stroke();
    ctx.font = 'italic 900 54px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('K.O.', 0, 2);
    ctx.restore();
  }

  ctx.restore(); // end well

  // Right Flank: 3-Piece NEXT Tower + SENT counter
  if (showNext) {
    const nx = wellX + bw + 8;
    ctx.fillStyle = '#0c1222';
    drawRoundedRect(ctx, nx, wellY, nextW, 214, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'center'; ctx.fillStyle = '#9db4db';
    ctx.fillText('NEXT', nx + nextW / 2, wellY + 18);
    const ms = Math.max(9, Math.floor(cellSize * 0.42));
    for (let i = 0; i < Math.min(3, snap.next.length); i++) {
      drawMiniPiece(ctx, snap.next[i], nx + nextW / 2, wellY + 56 + i * 56, i === 0 ? ms + 2 : ms);
    }

    // SENT pill below NEXT
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    drawRoundedRect(ctx, nx, wellY + 226, nextW, 68, 10);
    ctx.fill();
    ctx.font = '900 12px sans-serif'; ctx.fillStyle = '#9db4db';
    ctx.fillText('SENT', nx + nextW / 2, wellY + 244);
    ctx.font = '900 22px sans-serif'; ctx.fillStyle = accent;
    ctx.fillText(`+${snap.sent}`, nx + nextW / 2, wellY + 272);
  }

  ctx.restore();
  return { cardW, cardH, wellCenterX: x + wellX + bw / 2, wellCenterY: y + wellY + bh / 2 };
}
