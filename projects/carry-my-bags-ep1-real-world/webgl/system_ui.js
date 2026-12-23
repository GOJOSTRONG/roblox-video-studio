// ============================================================================
// ANIME PURE-LETTER RANK VFX & SOLO-LEVELING SYSTEM QUEST PANEL ENGINE
// ============================================================================
// - Rank Indicators (S, A, B, C, D, E): ZERO container boxes! Pure floating
//   stylized Rank Letters with saturated multi-stop gradients, orbiting anime
//   energy arcs, crackling sparks, and clean dark outlines (maintains vivid
//   rank colors without white washout!).
// - System Quest Panel (Act V): Holographic trapped-world quest window with
//   LOCKED LOGOUT warning and intense electric NEON + BLUE flickering "????"
//   reward display!
// - Payout Terminals (+48,000 CR / +40 CR), Neon Wall Clocks (05:30 / 11:42),
//   and container-less glowing "PART 2" cliffhanger emblem.
// ============================================================================
import * as THREE from 'three';
import { createHoloPanelMaterial } from './shaders.js';

export const RANK_PALETTES = {
  S: { stops: ['#ff1744', '#ff8c00', '#ffe14d'], glow: '#ff3d5a', spark: '#ffe46b', rim: '#ff9e40', power: 1.00 },
  A: { stops: ['#ea580c', '#f59e0b', '#fde047'], glow: '#f59e0b', spark: '#fef08a', rim: '#fbbf24', power: 0.90 },
  B: { stops: ['#6d28d9', '#c026d3', '#e879f9'], glow: '#c026d3', spark: '#f0abfc', rim: '#d946ef', power: 0.86 },
  C: { stops: ['#0369a1', '#06b6d4', '#67e8f9'], glow: '#00c8ff', spark: '#a5f3fc', rim: '#22d3ee', power: 0.76 },
  D: { stops: ['#047857', '#10b981', '#6ee7b7'], glow: '#10b981', spark: '#a7f3d0', rim: '#34d399', power: 0.62 },
  E: { stops: ['#475569', '#8898aa', '#64748b'], glow: '#64748b', spark: '#94a3b8', rim: '#94a3b8', power: 0.28 },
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
  const mid = 0.5 + 0.16 * Math.sin(shift);
  g.addColorStop(0.0, s0);
  g.addColorStop(Math.max(0.18, Math.min(0.82, mid)), s1);
  g.addColorStop(1.0, s2);
  return g;
}

function drawHoloFrame(ctx, W, H, paletteStops, glowCol, t, tintBg = ['rgba(6,14,32,0.88)', 'rgba(14,28,58,0.82)', 'rgba(5,10,24,0.90)']) {
  ctx.clearRect(0, 0, W, H);
  const pad = 28;
  const x = pad, y = pad, w = W - pad * 2, h = H - pad * 2;

  ctx.save();
  chamferPath(ctx, x, y, w, h, 34);
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, tintBg[0]);
  bg.addColorStop(0.5, tintBg[1]);
  bg.addColorStop(1, tintBg[2]);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.clip();
  ctx.strokeStyle = glowCol + '22';
  ctx.lineWidth = 2;
  for (let gx = x; gx < x + w; gx += 48) {
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
  }
  for (let gy = y; gy < y + h; gy += 36) {
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
  }
  const sweepX = x - 200 + ((t * 280) % (w + 500));
  const sheen = ctx.createLinearGradient(sweepX, y, sweepX + 180, y + h);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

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
function makeDynamicPanel(width3D, height3D, cw, ch, drawFn, fpsRate = 15, defaultGlow = 1.06) {
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const mat = createHoloPanelMaterial(tex);
  mat.uniforms.uGlow.value = defaultGlow;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width3D, height3D), mat);
  mesh.userData.ignoreSightline = true;
  mesh.renderOrder = 10;

  let lastKey = '';
  const update = (t, extra = {}) => {
    mat.uniforms.uTime.value = t;
    mat.uniforms.uGlitch.value = extra.glitch || 0;
    mat.uniforms.uOpacity.value = extra.opacity !== undefined ? extra.opacity : 1.0;
    mat.uniforms.uGlow.value = extra.glow !== undefined ? extra.glow : defaultGlow;
    const qt = Math.floor(t * fpsRate);
    const key = `${qt}_${extra.state || ''}_${extra.val || ''}_${extra.tryLogout || 0}`;
    if (key !== lastKey) {
      lastKey = key;
      drawFn(ctx, cw, ch, t, extra);
      tex.needsUpdate = true;
    }
  };
  drawFn(ctx, cw, ch, 0, {});
  tex.needsUpdate = true;
  return { mesh, mat, update };
}

// ============================================================================
// CORE: CONTAINER-LESS PURE FLOATING RANK LETTER WITH ANIME ENERGY VFX!
// ============================================================================
function drawPureRankLetter(ctx, cx, cy, fontSize, rankKey, t, extra = {}) {
  const pal = RANK_PALETTES[rankKey] || RANK_PALETTES.E;
  const isRevoked = extra.state === 'revoked';
  const isOverride = extra.state === 'override';
  const isCrimson = isRevoked || isOverride;

  const stops = isCrimson ? ['#b91c1c', '#ff1e42', '#ff6b81'] : pal.stops;
  const glow  = isCrimson ? '#ff1e42' : pal.glow;
  const spark = isCrimson ? '#ff7a8f' : pal.spark;
  const rim   = isCrimson ? '#ff4264' : pal.rim;
  const pwr   = isCrimson ? 0.95 : pal.power;

  const auraR = fontSize * 0.72;
  const ringR = fontSize * 0.56;

  // 1. Soft radial energy aura behind the pure letter (zero box, smooth alpha -> 0!)
  ctx.save();
  const aura = ctx.createRadialGradient(cx, cy, fontSize * 0.08, cx, cy, auraR);
  const pulse = 0.88 + 0.12 * Math.sin(t * 5.2 + cx * 0.01);
  aura.addColorStop(0.0, glow + (pwr > 0.5 ? '78' : '38'));
  aura.addColorStop(0.46, glow + (pwr > 0.5 ? '36' : '16'));
  aura.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.globalAlpha = pulse;
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Orbiting anime energy arcs & subtle magic ring wisps hugging the pure letter!
  ctx.save();
  ctx.translate(cx, cy);
  const rot1 = t * (1.2 + pwr * 1.4);
  const rot2 = -t * (0.9 + pwr * 1.1) + 1.2;

  ctx.lineCap = 'round';
  ctx.shadowColor = glow;
  ctx.shadowBlur = pwr > 0.4 ? 18 : 8;

  // Outer sweeping neon energy crescent arcs
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(3, fontSize * (pwr > 0.4 ? 0.026 : 0.014));
  ctx.globalAlpha = pwr > 0.4 ? 0.86 : 0.42;
  for (let i = 0; i < (pwr > 0.4 ? 3 : 2); i++) {
    const a0 = rot1 + (i * Math.PI * 2) / (pwr > 0.4 ? 3 : 2);
    const span = pwr > 0.4 ? 0.95 : 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, a0, a0 + span);
    ctx.stroke();
  }

  // Inner counter-rotating fine spark arc
  if (pwr > 0.45) {
    ctx.strokeStyle = spark;
    ctx.lineWidth = Math.max(2, fontSize * 0.014);
    ctx.globalAlpha = 0.72;
    for (let i = 0; i < 2; i++) {
      const a0 = rot2 + i * Math.PI;
      ctx.beginPath();
      ctx.arc(0, 0, ringR * 0.82, a0, a0 + 0.72);
      ctx.stroke();
    }
  }

  // 3. Rising & orbiting energy sparks / crackling micro-bolts around the letter!
  const sparkCount = pwr > 0.5 ? 14 : 6;
  for (let i = 0; i < sparkCount; i++) {
    const seed = i * 2.39996;
    const phase = (t * (0.75 + (i % 4) * 0.28) + i * 0.19) % 1.0;
    const ang = seed + t * (i % 2 === 0 ? 0.7 : -0.55);
    const dist = ringR * (0.72 + phase * 0.46);
    const sx = Math.cos(ang) * dist;
    const sy = Math.sin(ang) * dist - phase * fontSize * 0.20;
    const alpha = Math.sin(phase * Math.PI) * (pwr > 0.4 ? 0.95 : 0.45);
    const r = Math.max(2.2, fontSize * (0.014 + (i % 3) * 0.008) * (1.0 - phase * 0.4));

    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : spark;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
    // Crisp 4-point diamond energy spark
    ctx.beginPath();
    ctx.moveTo(sx, sy - r * 1.9);
    ctx.lineTo(sx + r * 0.75, sy);
    ctx.lineTo(sx, sy + r * 1.9);
    ctx.lineTo(sx - r * 0.75, sy);
    ctx.closePath();
    ctx.fill();
  }

  // Jagged lightning arcs for high-tier ranks (S, A, B) or Crimson Revoked/Override!
  if (pwr >= 0.80 || isCrimson) {
    const bolts = isCrimson ? 4 : 3;
    ctx.strokeStyle = isCrimson ? '#ff6b81' : spark;
    ctx.lineWidth = Math.max(2.5, fontSize * 0.015);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;
    for (let b = 0; b < bolts; b++) {
      const bt = Math.floor(t * 14) * 1.7 + b * 2.1;
      const ba = (b / bolts) * Math.PI * 2 + Math.sin(bt) * 0.8;
      const r0 = ringR * 0.62;
      const r1 = ringR * 1.08;
      ctx.globalAlpha = 0.55 + 0.35 * Math.abs(Math.sin(t * 16 + b * 3.1));
      ctx.beginPath();
      ctx.moveTo(Math.cos(ba) * r0, Math.sin(ba) * r0);
      const midA = ba + 0.14 * Math.sin(bt * 3.7);
      const midR = (r0 + r1) * 0.52;
      ctx.lineTo(Math.cos(midA) * midR, Math.sin(midA) * midR);
      ctx.lineTo(Math.cos(ba - 0.06) * r1, Math.sin(ba - 0.06) * r1);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 4. PURE BOLD STYLIZED RANK LETTER (Thick dark ink outline + rich saturated metallic gradient + neon halo!)
  ctx.save();
  ctx.font = `900 ${Math.round(fontSize)}px "Lilita One", "Arial Black", Impact, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Deep shadow + thick ink outline so pure letter reads 100% crisp over bright marble OR dark night!
  ctx.shadowColor = 'rgba(2, 4, 10, 0.92)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = Math.round(fontSize * 0.032);
  ctx.strokeStyle = '#05070e';
  ctx.lineWidth = Math.max(10, Math.round(fontSize * 0.095));
  ctx.strokeText(rankKey, cx, cy);

  // Colored outer neon aura glow around letter silhouette
  ctx.shadowOffsetY = 0;
  ctx.shadowColor = glow;
  ctx.shadowBlur = pwr > 0.4 ? 30 : 12;
  ctx.fillStyle = makeGrad(ctx, cx - fontSize * 0.25, cy - fontSize * 0.42, cx + fontSize * 0.25, cy + fontSize * 0.42, stops, t * 2.8);
  ctx.fillText(rankKey, cx, cy);

  // Crisp bright color-matched inner highlight edge (keeps vivid color instead of whitewash!)
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(2.5, fontSize * 0.018);
  ctx.strokeStyle = spark;
  ctx.globalAlpha = pwr > 0.4 ? 0.62 : 0.30;
  ctx.strokeText(rankKey, cx, cy);

  // Subtle weathered fracture crack lines across dull E-rank or crimson states
  if (rankKey === 'E' || isCrimson) {
    ctx.globalAlpha = isCrimson ? 0.92 : 0.55;
    ctx.strokeStyle = isCrimson ? '#ffe0e6' : '#1e293b';
    ctx.lineWidth = Math.max(2.5, fontSize * 0.015);
    ctx.beginPath();
    ctx.moveTo(cx - fontSize * 0.16, cy - fontSize * 0.24);
    ctx.lineTo(cx + fontSize * 0.02, cy - fontSize * 0.02);
    ctx.lineTo(cx - fontSize * 0.08, cy + fontSize * 0.12);
    ctx.lineTo(cx + fontSize * 0.14, cy + fontSize * 0.28);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Container-less floating glowing crimson sub-stamp ONLY when Revoked or Override!
  if (isRevoked || isOverride) {
    const tag = isRevoked ? 'REVOKED' : 'LOCKED';
    ctx.save();
    ctx.translate(cx, cy + fontSize * 0.48);
    ctx.rotate(-0.07);
    ctx.font = `900 ${Math.round(fontSize * 0.24)}px "Lilita One", "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#090205';
    ctx.lineWidth = Math.max(8, Math.round(fontSize * 0.055));
    ctx.strokeText(tag, 0, 0);
    ctx.shadowColor = '#ff1a40';
    ctx.shadowBlur = 24;
    ctx.fillStyle = makeGrad(ctx, -140, 0, 140, 0, ['#ff1e42', '#ff758f', '#ff1e42'], t * 6.0);
    ctx.fillText(tag, 0, 0);
    ctx.restore();
  }
}

// ----------------------------------------------------------------------------
// 1. PURE CONTAINER-LESS FLOATING RANK LETTER (B, C, E, REVOKED, OVERRIDE!)
// ----------------------------------------------------------------------------
export function createRankStatusPanel(rankKey, opts = {}) {
  const size3D = opts.size || 2.35;
  return makeDynamicPanel(size3D, size3D, 512, 512, (ctx, W, H, t, extra) => {
    ctx.clearRect(0, 0, W, H);
    drawPureRankLetter(ctx, W * 0.5, H * 0.5, 275, rankKey, t, extra);
  }, 15, 1.05);
}

// ----------------------------------------------------------------------------
// 2. PURE CONTAINER-LESS FLOATING RANK LADDER (S -> A -> B -> C -> D -> E)
// ----------------------------------------------------------------------------
export function createRankLadderPanel(w3 = 3.8, h3 = 8.4) {
  return makeDynamicPanel(w3, h3, 512, 1280, (ctx, W, H, t) => {
    ctx.clearRect(0, 0, W, H);
    const tiers = [
      { rk: 'S', sz: 186 },
      { rk: 'A', sz: 170 },
      { rk: 'B', sz: 158 },
      { rk: 'C', sz: 146 },
      { rk: 'D', sz: 132 },
      { rk: 'E', sz: 112 },
    ];
    const topY = 128;
    const stepY = 204;
    tiers.forEach((item, i) => {
      const cy = topY + i * stepY;
      // Subtle horizontal floating offset creates a dynamic floating cascade
      const swayX = Math.sin(t * 1.8 + i * 0.9) * 8;
      drawPureRankLetter(ctx, W * 0.5 + swayX, cy, item.sz, item.rk, t + i * 0.4);
    });
  }, 15, 1.06);
}

// ----------------------------------------------------------------------------
// 3. ACT V TRAPPED-WORLD SYSTEM QUEST PANEL — LOGOUT LOCKED + FLICKERING NEON-BLUE "????"
// ----------------------------------------------------------------------------
export function createQuestPanel(w3 = 3.85, h3 = 2.65) {
  return makeDynamicPanel(w3, h3, 1024, 704, (ctx, W, H, t, extra) => {
    // High-frequency neon-cyan <-> deep electric-blue flicker engine!
    const fastSin = 0.5 + 0.5 * Math.sin(t * 36.0 + Math.sin(t * 13.0) * 2.6);
    const arcPulse = Math.abs(Math.sin(t * 59.0 + 0.7)) > 0.66 ? 1.0 : 0.0;
    const flick = Math.min(1.0, Math.max(0.0, fastSin * 0.72 + arcPulse * 0.48));
    const isCyanPhase = flick > 0.52;

    const frameStops = isCyanPhase
      ? ['#00f5ff', '#2563eb', '#38bdf8']
      : ['#1d4ed8', '#00e5ff', '#1e40af'];
    const frameGlow = isCyanPhase ? '#00f0ff' : '#2563eb';

    const { x, y, w, h } = drawHoloFrame(
      ctx, W, H, frameStops, frameGlow, t,
      ['rgba(4,12,34,0.92)', 'rgba(8,24,62,0.88)', 'rgba(3,9,26,0.94)'],
    );

    // 1. Top System Quest Header Bar
    ctx.save();
    chamferPath(ctx, x + 24, y + 20, w - 48, 72, 14);
    const hGrad = ctx.createLinearGradient(x + 24, y, x + w - 24, y);
    hGrad.addColorStop(0, 'rgba(0, 224, 255, 0.34)');
    hGrad.addColorStop(0.5, 'rgba(37, 99, 235, 0.44)');
    hGrad.addColorStop(1, 'rgba(0, 224, 255, 0.34)');
    ctx.fillStyle = hGrad;
    ctx.fill();
    ctx.strokeStyle = isCyanPhase ? '#00f5ff' : '#3b82f6';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = '900 34px "Arial Black", sans-serif';
    ctx.fillStyle = isCyanPhase ? '#c8ffff' : '#93c5fd';
    ctx.shadowColor = frameGlow;
    ctx.shadowBlur = 16;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('[ ! ]  SYSTEM QUEST  //  NEW WORLD', W / 2, y + 56);
    ctx.restore();

    // 2. Quest Objective Title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 46px "Lilita One", "Arial Black", sans-serif';
    ctx.strokeStyle = '#040814';
    ctx.lineWidth = 7;
    ctx.strokeText('SURVIVE MOUNT HUA', W / 2, y + 144);
    ctx.fillStyle = '#e0f2fe';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 14;
    ctx.fillText('SURVIVE MOUNT HUA', W / 2, y + 144);

    ctx.shadowBlur = 0;
    ctx.font = '800 25px monospace';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('QUEST ACCEPTED AUTOMATICALLY  •  NO ESCAPE', W / 2, y + 194);
    ctx.restore();

    // 3. CANNOT LOG OUT Warning Strip (flashes stronger crimson when Gary taps it!)
    const tryDeny = extra.tryLogout || 0;
    const denyPulse = tryDeny > 0.05 ? (0.65 + 0.35 * Math.sin(t * 42.0)) : 0.0;
    ctx.save();
    const lx = x + 46, ly = y + 228, lw = w - 92, lh = 72;
    const shakeX = tryDeny > 0.05 ? Math.sin(t * 75.0) * 10 * tryDeny : 0;
    ctx.translate(shakeX, 0);
    chamferPath(ctx, lx, ly, lw, lh, 12);
    ctx.fillStyle = tryDeny > 0.05
      ? `rgba(220, 20, 56, ${0.42 + denyPulse * 0.36})`
      : 'rgba(153, 27, 45, 0.36)';
    ctx.fill();
    ctx.strokeStyle = tryDeny > 0.05 ? '#ff335c' : '#ef4444';
    ctx.shadowColor = '#ff1e42';
    ctx.shadowBlur = 16 + denyPulse * 18;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.font = '900 32px "Arial Black", sans-serif';
    ctx.fillStyle = '#ffd0d8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      tryDeny > 0.25 ? '✕  LOGOUT DENIED  //  CANNOT LOG OUT' : '✕  LOGOUT :  LOCKED  —  CANNOT LOG OUT',
      W / 2, ly + lh / 2 + 1,
    );
    ctx.restore();

    // 4. SHOWSTOPPER REWARD ZONE: "REWARD: ????" (INTENSE NEON CYAN & DEEP BLUE FLICKERING!)
    const rBoxX = x + 46, rBoxY = y + 324, rBoxW = w - 92, rBoxH = h - 356;
    ctx.save();
    chamferPath(ctx, rBoxX, rBoxY, rBoxW, rBoxH, 18);
    const rBg = ctx.createLinearGradient(rBoxX, rBoxY, rBoxX + rBoxW, rBoxY + rBoxH);
    rBg.addColorStop(0, isCyanPhase ? 'rgba(0, 72, 118, 0.62)' : 'rgba(12, 34, 96, 0.72)');
    rBg.addColorStop(0.5, isCyanPhase ? 'rgba(0, 128, 168, 0.44)' : 'rgba(29, 78, 216, 0.48)');
    rBg.addColorStop(1, isCyanPhase ? 'rgba(4, 48, 96, 0.62)' : 'rgba(15, 23, 72, 0.74)');
    ctx.fillStyle = rBg;
    ctx.fill();
    ctx.strokeStyle = isCyanPhase ? '#00fff2' : '#3b82f6';
    ctx.shadowColor = isCyanPhase ? '#00f5ff' : '#2563eb';
    ctx.shadowBlur = 22 + flick * 18;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Label: REWARD
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = isCyanPhase ? '#00f5ff' : '#3b82f6';
    ctx.shadowBlur = 12;
    ctx.font = '900 32px "Arial Black", sans-serif';
    ctx.fillStyle = isCyanPhase ? '#7ef9ff' : '#60a5fa';
    ctx.fillText('◆  QUEST REWARD  ◆', W / 2, rBoxY + 46);

    // Crackling Neon-Cyan & Electric-Blue Lightning Arcs around "????"
    const qY = rBoxY + rBoxH * 0.60;
    for (let b = 0; b < 6; b++) {
      const seed = Math.floor(t * 24) * 3.1 + b * 1.9;
      const bx0 = W * 0.24 + (b / 5) * W * 0.52;
      const by0 = qY + (b % 2 === 0 ? -56 : 56);
      const bx1 = bx0 + Math.sin(seed * 2.3) * 78;
      const by1 = by0 + Math.cos(seed * 1.7) * 28;
      ctx.strokeStyle = b % 2 === 0 ? '#00fff0' : '#3b82f6';
      ctx.shadowColor = b % 2 === 0 ? '#00f5ff' : '#1d4ed8';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3.5;
      ctx.globalAlpha = 0.55 + 0.45 * flick;
      ctx.beginPath();
      ctx.moveTo(bx0, by0);
      ctx.lineTo((bx0 + bx1) * 0.5 + Math.sin(seed * 5.1) * 18, (by0 + by1) * 0.5 + Math.cos(seed * 4.7) * 14);
      ctx.lineTo(bx1, by1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    // Chromatic electric-blue / neon-cyan flicker ghost offsets + per-character alternating NEON & BLUE flicker on "????"!
    const qChars = ['?', '?', '?', '?'];
    const qFont = '900 158px "Lilita One", "Arial Black", Impact, sans-serif';
    const jitterX = (arcPulse > 0.5 ? (Math.sin(t * 110.0) * 5) : 0);
    const splitOff = 4 + flick * 7;
    const spacing = 104;
    const startX = W / 2 - spacing * 1.5;

    ctx.font = qFont;
    ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
      const ch = qChars[i];
      const cx = startX + i * spacing + jitterX;
      // Asynchronous high-frequency per-glyph flicker between blazing NEON CYAN and deep ELECTRIC BLUE!
      const cPhase = 0.5 + 0.5 * Math.sin(t * 40.0 + i * 1.85 + Math.sin(t * 14.0 + i) * 1.9);
      const isNeon = cPhase > 0.48;
      const yJit = (Math.abs(Math.sin(t * 62.0 + i * 2.7)) > 0.78) ? (i % 2 === 0 ? -4 : 4) : 0;

      // Deep electric blue offset ghost
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#0044ff';
      ctx.shadowColor = '#0055ff';
      ctx.shadowBlur = 28;
      ctx.fillText(ch, cx + splitOff, qY + yJit);

      // Blazing neon cyan offset ghost
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#00fff2';
      ctx.shadowColor = '#00f7ff';
      ctx.shadowBlur = 30;
      ctx.fillText(ch, cx - splitOff, qY + yJit);

      // Bold dark outline for maximum legibility
      ctx.globalAlpha = 1.0;
      ctx.lineWidth = 13;
      ctx.strokeStyle = '#02081a';
      ctx.shadowBlur = 0;
      ctx.strokeText(ch, cx, qY + yJit);

      // Saturated alternating NEON CYAN <-> DEEP HYPER BLUE gradient fill (never washes out to white!)
      const gStops = isNeon
        ? ['#00fff2', '#00d9ff', '#0066ff']
        : ['#0038e8', '#1d6bff', '#00eeff'];
      ctx.fillStyle = makeGrad(ctx, cx - 35, qY - 68, cx + 35, qY + 68, gStops, t * 18.0 + i * 1.5);
      ctx.shadowColor = isNeon ? '#00fff2' : '#1d4ed8';
      ctx.shadowBlur = 28 + cPhase * 18;
      ctx.fillText(ch, cx, qY + yJit);

      // Crisp inner neon edge
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3;
      ctx.strokeStyle = isNeon ? '#7efcff' : '#60a5fa';
      ctx.strokeText(ch, cx, qY + yJit);
    }
    ctx.restore();
  }, 30, 1.06);
}

// ----------------------------------------------------------------------------
// 4. CONTAINER-LESS CINEMATIC "PART 2" CLIFFHANGER EMBLEM
// ----------------------------------------------------------------------------
export function createPart2Card(w3 = 3.9, h3 = 1.6) {
  return makeDynamicPanel(w3, h3, 1024, 420, (ctx, W, H, t) => {
    ctx.clearRect(0, 0, W, H);
    const pulse = 0.85 + 0.15 * Math.sin(t * 7.5);

    // Soft neon-blue & gold radial glow backdrop (zero box!)
    ctx.save();
    const g = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 420);
    g.addColorStop(0.0, 'rgba(0, 224, 255, 0.34)');
    g.addColorStop(0.45, 'rgba(37, 99, 235, 0.18)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    // Top line: TO BE CONTINUED
    ctx.font = '900 44px "Arial Black", sans-serif';
    ctx.strokeStyle = '#04070f';
    ctx.lineWidth = 10;
    ctx.strokeText('TO BE CONTINUED', W / 2, 108);
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 18 * pulse;
    ctx.fillStyle = '#bfefff';
    ctx.fillText('TO BE CONTINUED', W / 2, 108);

    // Giant container-less glowing PART 2
    ctx.font = '900 182px "Lilita One", "Arial Black", Impact, sans-serif';
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#050812';
    ctx.lineWidth = 18;
    ctx.strokeText('PART 2', W / 2, 258);
    ctx.fillStyle = makeGrad(ctx, 220, 170, 804, 340, ['#ffd84d', '#00f5ff', '#3b82f6'], t * 4.5);
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 32 * pulse;
    ctx.fillText('PART 2', W / 2, 258);

    // Thin tapered electric streak underline
    const ug = ctx.createLinearGradient(160, 0, 864, 0);
    ug.addColorStop(0, 'rgba(0,245,255,0)');
    ug.addColorStop(0.5, '#00f5ff');
    ug.addColorStop(1, 'rgba(0,245,255,0)');
    ctx.fillStyle = ug;
    ctx.fillRect(160, 356, 704, 6);
    ctx.restore();
  }, 15, 1.08);
}

// ----------------------------------------------------------------------------
// 5. PAYOUT TERMINAL DISPLAY (+48,000 CR Gold vs +40 CR Dim Porter Screen)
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
  }, 15, 1.10);
}

// ----------------------------------------------------------------------------
// 6. GLOWING DIGITAL WALL CLOCK (05:30, 11:42)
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
  }, 15, 1.12);
}
