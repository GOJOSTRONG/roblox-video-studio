/**
 * Interactive Container-Less 60 FPS BlockSpin Board Renderer (Episode 3)
 * ======================================================================
 * - ZERO container text, ZERO prize boxes, minimal clean floating player label!
 * - Interactive board juice: piece-landing punch recoil, active-column drop beam,
 *   glowing block-shatter particles, combo halo rings & smooth 60 FPS attack bolts!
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
    g.fillStyle = 'rgba(13, 17, 28, 0.92)';
    g.fillRect(0, 0, width, height);
    g.fillStyle = 'rgba(22, 28, 44, 0.92)';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r + c) % 2 === 0) g.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.045)';
    for (let c = 1; c < cols; c++) g.fillRect(c * cellSize, 0, 1, height);
    for (let r = 1; r < rows; r++) g.fillRect(0, r * cellSize, width, 1);
    g.fillStyle = isDanger ? 'rgba(255,68,78,0.88)' : 'rgba(255,255,255,0.12)';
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
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.fillRect(x + 1, y + 1, s - 2, b);
  ctx.fillRect(x + 1, y + 1 + b, b, s - 2 - b);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(x + 1, y + s - 1 - b, s - 2, b);
  ctx.fillRect(x + s - 1 - b, y + 1, b, s - 2 - b);
  const ix = x + 1 + b, iy = y + 1 + b, isz = s - 2 - b * 2;
  if (isz > 2) {
    ctx.fillStyle = color;
    ctx.fillRect(ix, iy, isz, isz);
    ctx.fillStyle = 'rgba(255,255,255,0.36)';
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
  ctx.globalAlpha = a * 0.16;
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.globalAlpha = a * 0.78;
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
 * Clean Interactive Container-Less Playfield:
 *   - Minimal floating player name only (zero boxed headers, zero cluttered text!)
 *   - Interactive drop-column light beam + micro clear bounce recoil!
 */
export function drawBlockSpinBoard(ctx, snap, simTime, opts) {
  const {
    x, y, cellSize, accent = '#ffd858', label = 'GARY',
    showNext = true, showGarbage = true, isSlowMoFocus = false,
    shakeX = 0, shakeY = 0,
  } = opts;

  const bw = cellSize * 10;
  const bh = cellSize * 20;
  const meterW = showGarbage ? Math.max(8, Math.round(cellSize * 0.26)) : 0;
  const nextW = showNext ? Math.max(48, Math.round(cellSize * 2.02)) : 0;
  const isCompact = cellSize < 30;
  const headerH = isCompact ? 34 : 44;
  const wellX = meterW ? meterW + 8 : 0;
  const wellY = headerH;
  const cardW = wellX + bw + (nextW ? 10 + nextW : 0);
  const cardH = headerH + bh;

  // Interactive clear-impact & hard-drop spring punch!
  let clearKickY = 0;
  if (snap.clearFx) {
    const dtC = simTime - snap.clearFx.t;
    if (dtC >= 0 && dtC < 0.22) {
      clearKickY = Math.sin((dtC / 0.22) * Math.PI) * (isCompact ? 4.5 : 7.5);
    }
  } else if (snap.dropAgo !== undefined && snap.dropAgo >= 0 && snap.dropAgo < 0.12) {
    clearKickY = Math.sin((snap.dropAgo / 0.12) * Math.PI) * (isCompact ? 1.8 : 2.8);
  }

  ctx.save();
  ctx.translate(x + shakeX, y + shakeY + clearKickY);

  // --- ULTRA-MINIMAL CONTAINER-LESS FLOATING NAME (ZERO BOXES, ZERO CLUTTER!) ---
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(wellX + 7, headerH * 0.48, isCompact ? 4.5 : 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `900 ${isCompact ? 19 : 25}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(8,12,22,0.92)'; ctx.lineWidth = isCompact ? 4 : 5;
  ctx.strokeText(label, wellX + 20, headerH * 0.48);
  ctx.fillStyle = '#f8faff';
  ctx.fillText(label, wellX + 20, headerH * 0.48);
  ctx.restore();

  // --- SLEEK GARBAGE WARNING BAR ---
  if (showGarbage) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    drawRoundedRect(ctx, 0, wellY, meterW, bh, 4);
    ctx.fill();
    const segH = bh / 20;
    for (let r = 1; r <= 20; r++) {
      if (r <= snap.inc) {
        const sy = wellY + bh - r * segH + 1;
        ctx.fillStyle = r <= 3 ? '#ffd248' : (r <= 7 ? '#ff8240' : '#ff3850');
        ctx.fillRect(1, sy, meterW - 2, segH - 1.5);
      }
    }
  }

  // --- FROSTED PLAYFIELD WELL ---
  ctx.save();
  ctx.translate(wellX, wellY);

  ctx.save();
  ctx.shadowColor = isSlowMoFocus ? accent : 'rgba(0,0,0,0.52)';
  ctx.shadowBlur = isSlowMoFocus ? 28 : 16;
  ctx.fillStyle = '#0e121d';
  drawRoundedRect(ctx, 0, 0, bw, bh, 9);
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, 0, 0, bw, bh, 9);
  ctx.clip();

  drawPlayfieldGrid(ctx, bw, bh, cellSize, 10, 20, snap.danger);

  // Interactive subtle column light beam guiding the active falling tetromino!
  if (snap.piece && !snap.over) {
    const [pType, px, py, rot] = snap.piece;
    const cells = SHAPES[pType][rot];
    let minC = 10, maxC = -1;
    for (const [, dc] of cells) { minC = Math.min(minC, px + dc); maxC = Math.max(maxC, px + dc); }
    if (maxC >= minC) {
      const col = COLORS[pType];
      ctx.save();
      const grad = ctx.createLinearGradient(0, Math.max(0, py * cellSize), 0, bh);
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.085;
      ctx.fillStyle = grad;
      ctx.fillRect(minC * cellSize, Math.max(0, py * cellSize), (maxC - minC + 1) * cellSize, bh);
      ctx.restore();
    }
  }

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

  // Interactive hard-drop landing shockwave sheen!
  if (snap.dropAgo !== undefined && snap.dropAgo >= 0 && snap.dropAgo < 0.14 && !snap.over) {
    const dp = 1.0 - snap.dropAgo / 0.14;
    const dCol = COLORS[snap.lastPieceType] || accent;
    ctx.save();
    ctx.globalAlpha = dp * 0.22;
    const dg = ctx.createLinearGradient(0, bh * 0.55, 0, bh);
    dg.addColorStop(0, 'rgba(255,255,255,0)');
    dg.addColorStop(1, dCol);
    ctx.fillStyle = dg;
    ctx.fillRect(0, bh * 0.55, bw, bh * 0.45);
    ctx.restore();
  }

  // Interactive Line-Clear Laser Beams + Explosive Glossy Block Shards!
  if (snap.clearFx) {
    const dt = simTime - snap.clearFx.t;
    if (dt >= 0 && dt < 0.56) {
      const p = dt / 0.56;
      const beamAlpha = dt < 0.30 ? Math.sin((1 - dt / 0.30) * Math.PI) : 0;
      for (const row of snap.clearFx.rows) {
        const ry = row * cellSize;
        if (beamAlpha > 0) {
          ctx.save();
          ctx.fillStyle = snap.clearFx.color;
          ctx.globalAlpha = beamAlpha * 0.52;
          ctx.fillRect(0, ry - 2, bw, cellSize + 4);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = beamAlpha * 0.95;
          const beamW = bw * Math.min(1, (dt / 0.30) * 1.9);
          ctx.fillRect((bw - beamW) / 2, ry + 3, beamW, cellSize - 6);
          ctx.restore();
        }
        for (let i = 0; i < 12; i++) {
          const sx0 = (i + 0.5) * (bw / 12);
          const ang = ((i * 67 + row * 31) % 360) * Math.PI / 180;
          const spd = 80 + ((i * 29) % 100);
          const pxp = sx0 + Math.cos(ang) * spd * dt;
          const pyp = ry + cellSize * 0.5 + Math.sin(ang) * spd * dt + 230 * dt * dt;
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

  // Danger top edge pulse
  if (snap.danger && !snap.over) {
    const pulse = 0.28 + 0.36 * Math.abs(Math.sin(simTime * 11));
    const dg = ctx.createLinearGradient(0, 0, 0, cellSize * 4);
    dg.addColorStop(0, `rgba(255, 45, 65, ${pulse.toFixed(2)})`);
    dg.addColorStop(1, 'rgba(255, 45, 65, 0)');
    ctx.fillStyle = dg;
    ctx.fillRect(0, 0, bw, cellSize * 4);
  }

  // Clean Floating Action Callout (zero box!)
  if (snap.banner) {
    const dt = simTime - snap.banner.t;
    if (dt >= 0 && dt < 1.05) {
      const prog = dt / 1.05;
      const alpha = prog > 0.70 ? (1 - prog) / 0.30 : 1;
      const sc = prog < 0.14 ? 0.72 + (prog / 0.14) * 0.36 : 1.08 - (prog - 0.14) * 0.08;
      ctx.save();
      ctx.translate(bw / 2, bh * 0.38 - prog * 28);
      ctx.scale(sc, sc);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.font = `italic 900 ${isCompact ? 22 : 28}px "Trebuchet MS", sans-serif`;
      ctx.strokeStyle = 'rgba(8,12,24,0.92)'; ctx.lineWidth = 7;
      ctx.strokeText(snap.banner.text, 0, 0);
      ctx.fillStyle = snap.banner.color || '#ffd858';
      ctx.fillText(snap.banner.text, 0, 0);
      ctx.restore();
    }
  }

  // Crisp K.O. Stamp (zero container!)
  if (snap.over) {
    ctx.fillStyle = 'rgba(10, 12, 20, 0.58)';
    ctx.fillRect(0, 0, bw, bh);
    ctx.save();
    ctx.translate(bw / 2, bh / 2);
    ctx.rotate(-0.10);
    ctx.font = `italic 900 ${isCompact ? 54 : 68}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#090c14'; ctx.lineWidth = 11;
    ctx.strokeText('K.O.', 0, 0);
    ctx.fillStyle = '#ff384f';
    ctx.fillText('K.O.', 0, 0);
    ctx.restore();
  }
  ctx.restore(); // end clip

  // Hairline glass edge (ZERO heavy neon box!)
  ctx.strokeStyle = snap.over
    ? 'rgba(255,56,79,0.68)'
    : (isSlowMoFocus ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0.16)');
  ctx.lineWidth = isSlowMoFocus ? 2 : 1.25;
  drawRoundedRect(ctx, 0, 0, bw, bh, 9);
  ctx.stroke();

  ctx.restore(); // end well

  // --- FLOATING NEXT PIECES ONLY (MINIMAL TEXT!) ---
  if (showNext) {
    const nx = wellX + bw + 10;
    const ms = Math.max(9, Math.floor(cellSize * 0.40));
    for (let i = 0; i < Math.min(3, snap.next.length); i++) {
      drawMiniPiece(ctx, snap.next[i], nx + nextW / 2, wellY + 34 + i * 52, i === 0 ? ms + 2 : ms);
    }
  }

  ctx.restore();
  return { cardW, cardH, wellCenterX: x + wellX + bw / 2, wellCenterY: y + wellY + bh / 2 };
}
