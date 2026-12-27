#!/usr/bin/env node
/**
 * 100% Pure-Mechanics 60 FPS BlockSpin Sky Castle Match Simulator (Episode 3)
 * Runs the verbatim GOJOSTRONG/Tetris-Battle-APK (DuoGame.ts + AIGame.ts + Board.ts)
 * engine at NATIVE 60 FPS from empty 20x10 boards with ZERO fake wins or board tampering!
 *
 * All 7 Brand-New 60 FPS Authentic Matches:
 *   1. garyVsBob      (seed 801: clumsy vs hard)         — Real Bacon Bob K.O. (Cozy Cottage!)
 *   2. garyVsHooks    (seed 816: easy vs expert)         — Real Capt. Hooks K.O. (Gary stays in Cardboard Box!)
 *   3. catCondoWin    (seed 830: cat_paw vs clumsy)      — Real Chef Cat 3-line win (3-Tier Cat Tree Condo!)
 *   4. pearlVillaWin  (seed 845: hard vs easy)           — Real Madam Pearl K.O. (Bakery Villa!)
 *   5. tomMansionWin  (seed 860: godly vs hard)          — Real Baker Tom K.O. (Grand Mansion!)
 *   6. briggsPentWin  (seed 875: expert vs easy)         — Real Briggs K.O. (Diamond Penthouse!)
 *   7. skyCastleFinal (seed 95: easy->godly @ 8.2s vs expert->hard) — Real Sky Castle Comeback!
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createRng, BlockSpinPlayer, AIPlayer, canFit, Tetromino,
} from './engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJ_DIR = path.resolve(__dirname, '..', '..');
const SIM_DIR = path.join(PROJ_DIR, 'assets', 'sim');
fs.mkdirSync(SIM_DIR, { recursive: true });

class AIDriver {
  constructor(player, profile, rng) {
    this.player = player;
    this.ai = new AIPlayer(profile, rng);
    this.moveTimer = 0; this.dropTimer = 0; this.state = 'STEER';
    this.target = null; this.lastPiece = null;
    this.rotFails = 0; this.moveFails = 0; this.lifeMs = 0;
  }
  setProfile(profile, rng) {
    this.ai = new AIPlayer(profile, rng);
    this.target = null; this.lastPiece = null; this.lifeMs = 0;
  }
  tick(dtMs, simTime, onEvent) {
    const pl = this.player;
    if (pl.isGameOver || !pl.currentPiece) return null;
    if (pl.currentPiece !== this.lastPiece || !this.target) {
      this.lastPiece = pl.currentPiece;
      this.target = this.ai.findBestMove(pl.board, pl.currentPiece, new Tetromino(pl.queue[0]));
      this.state = 'STEER'; this.moveTimer = 0; this.dropTimer = 0;
      this.rotFails = 0; this.moveFails = 0; this.lifeMs = 0;
    }
    this.lifeMs += dtMs;
    if (this.lifeMs > 1200) return this.performHardDrop(simTime, onEvent);
    if (this.state === 'STEER') {
      this.moveTimer += dtMs;
      if (this.moveTimer < this.ai.config.moveDelayMs) return null;
      this.moveTimer = 0;
      const p = pl.currentPiece;
      if (p.rotationIndex !== this.target.targetRotation) {
        const nextRot = (p.rotationIndex + 1) % 4;
        if (canFit(pl.board, new Tetromino(p.type, p.x, p.y, nextRot))) { p.rotationIndex = nextRot; onEvent('rotate', simTime); }
        else if (++this.rotFails >= 2) this.target.targetRotation = p.rotationIndex;
        return null;
      }
      if (p.x < this.target.targetX) {
        if (canFit(pl.board, new Tetromino(p.type, p.x + 1, p.y, p.rotationIndex))) { p.x++; onEvent('move', simTime); }
        else if (++this.moveFails >= 2) { this.state = 'DROP'; this.dropTimer = 0; }
        return null;
      }
      if (p.x > this.target.targetX) {
        if (canFit(pl.board, new Tetromino(p.type, p.x - 1, p.y, p.rotationIndex))) { p.x--; onEvent('move', simTime); }
        else if (++this.moveFails >= 2) { this.state = 'DROP'; this.dropTimer = 0; }
        return null;
      }
      this.state = 'DROP'; this.dropTimer = 0;
    }
    if (this.state === 'DROP') {
      this.dropTimer += dtMs;
      if (this.dropTimer >= this.ai.config.dropDelayMs) return this.performHardDrop(simTime, onEvent);
    }
    return null;
  }
  performHardDrop(simTime, onEvent) {
    const pl = this.player, p = pl.currentPiece;
    while (canFit(pl.board, new Tetromino(p.type, p.x, p.y + 1, p.rotationIndex))) p.y++;
    let wasRot = false, kickIdx = 0;
    if (this.target && this.target.tspinKick) {
      const tk = this.target.tspinKick;
      if (canFit(pl.board, new Tetromino(p.type, tk.kickX, tk.kickY, tk.nextRot))) {
        p.x = tk.kickX; p.y = tk.kickY; p.rotationIndex = tk.nextRot;
        wasRot = true; kickIdx = tk.kickIndex; onEvent('rotate', simTime);
      }
    }
    onEvent('harddrop', simTime);
    const res = pl.lockCurrentPiece(simTime, wasRot, kickIdx);
    this.target = null; this.lastPiece = null; this.lifeMs = 0;
    return res;
  }
}

function runAuthenticDuo60(opts) {
  const {
    seed, p1Prof, p2Prof, maxSec = 28,
    p1BoltColor = '#ffd858', p2BoltColor = '#c868ff',
    p1WinBanner = 'UPGRADED!', p2WinBanner = 'K.O.!',
    switchAtSec = null, p1AfterProf = null, p2AfterProf = null,
    holdAfterKoSec = 1.5,
  } = opts;

  const r1 = createRng(seed), r2 = createRng(seed * 31 + 17);
  const p1 = new BlockSpinPlayer(r1), p2 = new BlockSpinPlayer(r2);
  const d1 = new AIDriver(p1, p1Prof, r1), d2 = new AIDriver(p2, p2Prof, r2);

  const fps = 60, dt = 1000 / fps;
  const rawFrames = [], rawEvents = [], bigClearsP1AfterSwitch = [];
  let bolts = [];
  let switched = false, winner = null, koTime = null;
  let h1AtSwitch = 0, h2AtSwitch = 0;
  let lastHitP1 = -9, lastHitP2 = -9, lastClrP1 = -9, lastClrP2 = -9;
  let lastDropP1 = -9, lastDropP2 = -9, lastTypeP1 = 'T', lastTypeP2 = 'I';

  const applyLock = (side, res, t) => {
    if (!res) return;
    const attacker = side === 1 ? p1 : p2;
    const defender = side === 1 ? p2 : p1;
    if (res.cleared > 0) {
      if (side === 1) lastClrP1 = t; else lastClrP2 = t;
      let atk = res.attack;
      rawEvents.push({ type: res.tspin.isTSpin ? 'tspin' : `clear${Math.min(4, res.cleared)}`, side, lines: res.cleared, atk, t });
      if (res.combo >= 1) rawEvents.push({ type: 'combo', side, combo: res.combo, t });
      if (side === 1 && switched && (res.cleared >= 3 || res.tspin.isTSpin || atk >= 3)) {
        bigClearsP1AfterSwitch.push({ t, cleared: res.cleared, atk, tspin: res.tspin.isTSpin, b2b: attacker.b2b, combo: res.combo });
      }
      if (attacker.incomingGarbage > 0 && atk > 0) {
        const canceled = Math.min(attacker.incomingGarbage, atk);
        attacker.incomingGarbage -= canceled;
        atk -= canceled;
      }
      if (atk > 0) {
        defender.incomingGarbage += atk;
        attacker.linesSent += atk;
        bolts.push({ from: side, to: side === 1 ? 2 : 1, count: atk, t0: t, dur: 0.42, color: side === 1 ? p1BoltColor : p2BoltColor });
        rawEvents.push({ type: 'garbage_out', side, count: atk, t });
      }
    } else if (attacker.incomingGarbage > 0) {
      const ins = Math.min(8, attacker.incomingGarbage);
      attacker.incomingGarbage -= ins;
      attacker.addGarbageLines(ins);
      if (side === 1) lastHitP1 = t; else lastHitP2 = t;
      rawEvents.push({ type: 'garbage_in', side, count: ins, t });
    }
  };

  const checkRealWinner = (t) => {
    if (winner !== null) return true;
    if (!p1.isGameOver && !p2.isGameOver) return false;
    if (p1.isGameOver && !p2.isGameOver) winner = 2;
    else if (p2.isGameOver && !p1.isGameOver) winner = 1;
    else winner = p1.score >= p2.score ? 1 : 2;
    koTime = t;
    if (winner === 1) {
      p1.kos = 1;
      p1.lastBanner = { text: p1WinBanner, subtext: '', color: '#ffd858', t };
      rawEvents.push({ type: 'ko', side: 2, winner: 1, t });
    } else {
      p2.kos = 1;
      p2.lastBanner = { text: p2WinBanner, subtext: '', color: '#ff6e78', t };
      rawEvents.push({ type: 'ko', side: 1, winner: 2, t });
    }
    return true;
  };

  const maxFrames = Math.round(maxSec * fps);
  for (let f = 0; f < maxFrames; f++) {
    const t = +(f / fps).toFixed(4);
    if (switchAtSec !== null && !switched && t >= switchAtSec) {
      switched = true;
      h1AtSwitch = p1.board.maxHeight();
      h2AtSwitch = p2.board.maxHeight();
      if (p1AfterProf) d1.setProfile(p1AfterProf, r1);
      if (p2AfterProf) d2.setProfile(p2AfterProf, r2);
      rawEvents.push({ type: 'awaken', side: 1, t });
    }
    if (winner === null) {
      const p1Type = p1.currentPiece ? p1.currentPiece.type : lastTypeP1;
      const r1Lock = d1.tick(dt, t, (ev) => {
        if (ev === 'harddrop') { lastDropP1 = t; lastTypeP1 = p1Type; }
        rawEvents.push({ type: ev, side: 1, t });
      });
      applyLock(1, r1Lock, t);
      if (!checkRealWinner(t)) {
        const p2Type = p2.currentPiece ? p2.currentPiece.type : lastTypeP2;
        const r2Lock = d2.tick(dt, t, (ev) => {
          if (ev === 'harddrop') { lastDropP2 = t; lastTypeP2 = p2Type; }
          rawEvents.push({ type: ev, side: 2, t });
        });
        applyLock(2, r2Lock, t);
        checkRealWinner(t);
      }
    }
    bolts = bolts.filter((b) => t - b.t0 < b.dur);
    const s1 = p1.snapshot(), s2 = p2.snapshot();
    // Interactive 3D reaction signals (hit flinch, clear pump, harddrop recoil & real piece type!)
    s1.hitAgo = +(t - lastHitP1).toFixed(3);
    s2.hitAgo = +(t - lastHitP2).toFixed(3);
    s1.clrAgo = +(t - lastClrP1).toFixed(3);
    s2.clrAgo = +(t - lastClrP2).toFixed(3);
    s1.dropAgo = +(t - lastDropP1).toFixed(3);
    s2.dropAgo = +(t - lastDropP2).toFixed(3);
    s1.lastPieceType = lastTypeP1;
    s2.lastPieceType = lastTypeP2;
    rawFrames.push({ t, p1: s1, p2: s2, bolts: bolts.map((b) => ({ ...b })) });
    if (winner !== null && t >= koTime + holdAfterKoSec) break;
  }

  return {
    winner, koTime, totalT: rawFrames[rawFrames.length - 1].t,
    p1Sent: p1.linesSent, p2Sent: p2.linesSent,
    p1Lines: p1.linesCleared, p2Lines: p2.linesCleared,
    h1AtSwitch, h2AtSwitch, rawFrames, rawEvents, bigClearsP1AfterSwitch,
  };
}

function sliceWindow60(run, windowDurSec, outFps = 60) {
  const endT = run.totalT;
  const startT = Math.max(0, endT - windowDurSec);
  const step = outFps === 30 ? 2 : 1;
  const frames = [];
  for (let i = 0; i < run.rawFrames.length; i += step) {
    const fr = run.rawFrames[i];
    if (fr.t < startT - 1e-5) continue;
    const nt = +(fr.t - startT).toFixed(4);
    const shiftBanner = (b) => b ? { ...b, t: +(b.t - startT).toFixed(4) } : null;
    const shiftFx = (fx) => fx ? { ...fx, t: +(fx.t - startT).toFixed(4) } : null;
    frames.push({
      t: nt,
      p1: { ...fr.p1, banner: shiftBanner(fr.p1.banner), clearFx: shiftFx(fr.p1.clearFx) },
      p2: { ...fr.p2, banner: shiftBanner(fr.p2.banner), clearFx: shiftFx(fr.p2.clearFx) },
      bolts: fr.bolts.map((b) => ({ ...b, t0: +(b.t0 - startT).toFixed(4) })),
    });
  }
  const events = run.rawEvents
    .filter((e) => e.t >= startT - 1e-5)
    .map((e) => ({ ...e, t: +(e.t - startT).toFixed(4) }));
  return {
    duration: +(frames[frames.length - 1].t).toFixed(2),
    fps: outFps,
    winner: run.winner,
    winT: run.koTime !== null ? +(run.koTime - startT).toFixed(2) : null,
    frames,
    events,
  };
}

function simulateSkyCastleFinal60() {
  const SWITCH_T = 8.2;
  const run = runAuthenticDuo60({
    seed: 95,
    p1Prof: 'easy',
    p2Prof: 'expert',
    switchAtSec: SWITCH_T,
    p1AfterProf: 'godly',
    p2AfterProf: 'hard',
    p1BoltColor: '#ffd858',
    p2BoltColor: '#c868ff',
    p1WinBanner: 'SKY CASTLE!',
    holdAfterKoSec: 1.35,
    maxSec: 24,
  });

  if (run.winner !== 1 || run.bigClearsP1AfterSwitch.length < 2) {
    throw new Error(`Expected authentic comeback win on seed 95, got winner=${run.winner}, bigs=${run.bigClearsP1AfterSwitch.length}`);
  }

  const b1 = run.bigClearsP1AfterSwitch[0];
  const b2 = run.bigClearsP1AfterSwitch[run.bigClearsP1AfterSwitch.length - 1];
  const lbl1 = b1.cleared >= 4 ? '4-ROW CLEAR!' : `${b1.cleared}-ROW CLEAR!`;
  const lbl2 = b2.cleared >= 4 ? '4-ROW CLEAR!' : `${b2.cleared}-ROW CLEAR!`;
  const slomoMarks = [
    { simT: b1.t, pre: 0.28, post: 0.28, label: lbl1, focusSide: 1 },
    { simT: b2.t, pre: 0.28, post: 0.28, label: lbl2, focusSide: 1 },
    { simT: run.koTime, pre: 0.28, post: 0.34, label: 'KNOCKED OUT!', focusSide: 1, isKO: true },
  ];

  const simTotal = run.totalT;
  const warpTable = [];
  let vTime = 0;
  for (let st = 0; st <= simTotal + 1e-6; st += 1 / 60) {
    let sp = 1.0, lbl = '', fSide = 1, fl = 0;
    for (const m of slomoMarks) {
      const dtM = st - m.simT;
      if (dtM >= -m.pre && dtM <= m.post) {
        const u = (dtM + m.pre) / (m.pre + m.post);
        const dip = Math.sin(u * Math.PI);
        const s = 1.0 - 0.78 * Math.pow(dip, 0.74);
        if (s < sp) { sp = s; lbl = m.label; fSide = m.focusSide; }
      }
      if (dtM >= 0 && dtM < 0.068) fl = 1;
    }
    warpTable.push({ simT: st, matchVt: vTime, speed: sp, label: lbl, focusSide: fSide, flash: fl });
    vTime += (1 / 60) / sp;
  }

  const simToMatchVt = (st) => {
    const idx = Math.min(warpTable.length - 1, Math.max(0, Math.round(st * 60)));
    return warpTable[idx].matchVt;
  };

  const outFps = 60, totalVt = warpTable[warpTable.length - 1].matchVt;
  const frames = [];
  let wIdx = 0;
  for (let vf = 0; vf <= Math.floor(totalVt * outFps); vf++) {
    const vt = vf / outFps;
    while (wIdx < warpTable.length - 2 && warpTable[wIdx + 1].matchVt < vt) wIdx++;
    const w = warpTable[wIdx];
    const rIdx = Math.min(run.rawFrames.length - 1, Math.max(0, Math.round(w.simT * 60)));
    const rf = run.rawFrames[rIdx];
    frames.push({
      vt: +vt.toFixed(4),
      simT: +w.simT.toFixed(4),
      speed: +w.speed.toFixed(3),
      slomoLabel: w.label,
      focusSide: w.focusSide,
      flash: w.flash,
      p1: rf.p1,
      p2: rf.p2,
      bolts: rf.bolts,
    });
  }

  return {
    duration: +totalVt.toFixed(3),
    fps: outFps,
    winner: run.winner,
    h1AtSwitch: run.h1AtSwitch,
    h2AtSwitch: run.h2AtSwitch,
    switchSimT: SWITCH_T,
    switchMatchVt: +simToMatchVt(SWITCH_T).toFixed(3),
    koMatchVt: +simToMatchVt(run.koTime).toFixed(3),
    slomoMarks: slomoMarks.map((m) => ({
      label: m.label, simT: +m.simT.toFixed(3),
      matchVt: +simToMatchVt(m.simT).toFixed(3),
      startVt: +simToMatchVt(Math.max(0, m.simT - m.pre)).toFixed(3),
      endVt: +simToMatchVt(Math.min(simTotal, m.simT + m.post)).toFixed(3),
      focusSide: m.focusSide, isKO: Boolean(m.isKO),
    })),
    events: run.rawEvents.map((e) => ({ ...e, simT: +e.t.toFixed(3), matchVt: +simToMatchVt(e.t).toFixed(3) })),
    frames,
  };
}

// =============================================================================
// RUN ALL 7 BRAND-NEW 60 FPS PURE-MECHANICS BLOCKSPIN SKY CASTLE MATCHES!
// =============================================================================
const rBob   = runAuthenticDuo60({ seed: 801, p1Prof: 'clumsy',  p2Prof: 'hard',   p2BoltColor: '#f27834', p2WinBanner: 'COTTAGE!', holdAfterKoSec: 1.5 });
const rHooks = runAuthenticDuo60({ seed: 816, p1Prof: 'easy',    p2Prof: 'expert', p2BoltColor: '#48b8ff', p2WinBanner: 'HOOK WIN!', holdAfterKoSec: 1.5 });
const rCat   = runAuthenticDuo60({ seed: 830, p1Prof: 'cat_paw', p2Prof: 'clumsy', p1BoltColor: '#ffbe44', p1WinBanner: 'CAT CONDO!', holdAfterKoSec: 1.6 });
const rPearl = runAuthenticDuo60({ seed: 845, p1Prof: 'hard',    p2Prof: 'easy',   p1BoltColor: '#ff78aa', p1WinBanner: 'VILLA!', holdAfterKoSec: 1.6 });
const rTom   = runAuthenticDuo60({ seed: 860, p1Prof: 'godly',   p2Prof: 'hard',   p1BoltColor: '#ffd248', p1WinBanner: 'MANSION!', holdAfterKoSec: 1.6 });
const rBrig  = runAuthenticDuo60({ seed: 875, p1Prof: 'expert',  p2Prof: 'easy',   p1BoltColor: '#c868ff', p1WinBanner: 'PENTHOUSE!', holdAfterKoSec: 1.6 });

const output = {
  generatedAt: new Date().toISOString(),
  engineMode: 'pure-mechanics-60fps-zero-cheat',
  garyVsBob:      sliceWindow60(rBob, 4.4, 60),
  garyVsHooks:    sliceWindow60(rHooks, 4.4, 60),
  catCondoWin:    sliceWindow60(rCat, 4.4, 60),
  pearlVillaWin:  sliceWindow60(rPearl, 4.4, 60),
  tomMansionWin:  sliceWindow60(rTom, 4.4, 60),
  briggsPentWin:  sliceWindow60(rBrig, 4.4, 60),
  skyCastleFinal: simulateSkyCastleFinal60(),
};

const outPath = path.join(SIM_DIR, 'matches-timeline.json');
fs.writeFileSync(outPath, JSON.stringify(output));
console.log(`[OK] Simulated ALL 7 PURE-MECHANICS 60 FPS matches -> ${outPath} (${(fs.statSync(outPath).size / 1e6).toFixed(2)} MB)`);
for (const k of ['garyVsBob', 'garyVsHooks', 'catCondoWin', 'pearlVillaWin', 'tomMansionWin', 'briggsPentWin', 'skyCastleFinal']) {
  const m = output[k];
  console.log(`  ${k.padEnd(16)} winner=P${m.winner}  winT=${m.winT ?? m.koMatchVt}s  ${m.frames.length} frames @ ${m.fps}fps (${m.duration}s)`);
}
const sf = output.skyCastleFinal;
for (const m of sf.slomoMarks) console.log(`    [60FPS SLOMO] ${m.label} @ simT=${m.simT}s -> matchVt=${m.matchVt}s`);
const post = sf.events.filter(e => e.side === 1 && e.simT >= sf.switchSimT && (e.type.startsWith('clear') || e.type === 'tspin'));
console.log('  [POST-SNEEZE GARY REAL CLEARS]:', post.map(e => `${e.type}(${e.lines}L,atk=${e.atk})@${e.simT}s`).join(', '));
