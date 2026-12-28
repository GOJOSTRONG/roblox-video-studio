#!/usr/bin/env node
/**
 * 100% Pure-Mechanics 60 FPS Spin Blox Choices Simulator (Episode 7: spinblox-harder)
 * Runs verbatim GOJOSTRONG/Tetris-Battle-APK (DuoGame.ts + AIGame.ts + Board.ts)
 * at NATIVE 60 FPS from empty 20x10 boards!
 *
 * Matches:
 *   1. choiceA_oneTileSlip  (Gary grinds hard vs rival record, then slips & tops out organically!)
 *   2. choiceD_catForfeit   (Gary dominates $100,000 final vs Briggs, then Chef Cat stomps
 *                            3 sideways paw-misdrops right onto the board before FORFEIT!)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRng, BlockSpinPlayer, AIPlayer, canFit, Tetromino } from './engine.js';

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
  tick(dtMs, simTime, onEvent, sabotageMode = false) {
    const pl = this.player;
    if (pl.isGameOver || !pl.currentPiece) return null;
    if (pl.currentPiece !== this.lastPiece || !this.target) {
      this.lastPiece = pl.currentPiece;
      if (sabotageMode) {
        // Chef Cat literally walks across the phone screen dropping sideways blocks onto the center!
        this.target = { targetRotation: 1, targetX: 4 + (Math.floor(simTime * 7) % 3) - 1, tspinKick: null };
      } else {
        this.target = this.ai.findBestMove(pl.board, pl.currentPiece, new Tetromino(pl.queue[0]));
      }
      this.state = 'STEER'; this.moveTimer = 0; this.dropTimer = 0;
      this.rotFails = 0; this.moveFails = 0; this.lifeMs = 0;
    }
    this.lifeMs += dtMs;
    if (this.lifeMs > (sabotageMode ? 300 : 1200)) return this.performHardDrop(simTime, onEvent);
    if (this.state === 'STEER') {
      this.moveTimer += dtMs;
      if (this.moveTimer < (sabotageMode ? 22 : this.ai.config.moveDelayMs)) return null;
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
      if (this.dropTimer >= (sabotageMode ? 28 : this.ai.config.dropDelayMs)) return this.performHardDrop(simTime, onEvent);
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
    seed, p1Prof, p2Prof, maxSec = 24,
    p1BoltColor = '#58f0ff', p2BoltColor = '#ff4860',
    p1WinBanner = 'NEW RECORD!', p2WinBanner = 'GAME OVER',
    holdAfterKoSec = 1.6,
    sabotageStartSec = null,
    forceForfeitSec = null,
  } = opts;

  const r1 = createRng(seed), r2 = createRng(seed * 31 + 17);
  const p1 = new BlockSpinPlayer(r1), p2 = new BlockSpinPlayer(r2);
  const d1 = new AIDriver(p1, p1Prof, r1), d2 = new AIDriver(p2, p2Prof, r2);

  const fps = 60, dt = 1000 / fps;
  const rawFrames = [], rawEvents = [];
  let bolts = [];
  let winner = null, koTime = null;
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
      p1.kos = 1; p1.lastBanner = { text: p1WinBanner, subtext: '', color: '#ffd858', t };
      rawEvents.push({ type: 'ko', side: 2, winner: 1, t });
    } else {
      p2.kos = 1; p2.lastBanner = { text: p2WinBanner, subtext: '', color: '#ff4860', t };
      rawEvents.push({ type: 'ko', side: 1, winner: 2, t });
    }
    return true;
  };

  const maxFrames = Math.round(maxSec * fps);
  for (let f = 0; f < maxFrames; f++) {
    const t = +(f / fps).toFixed(4);
    const sab = (sabotageStartSec !== null && t >= sabotageStartSec);
    if (winner === null) {
      if (forceForfeitSec !== null && t >= forceForfeitSec) {
        winner = 2;
        koTime = t;
        p1.lastBanner = { text: 'FORFEITED!', subtext: 'PAW TAP', color: '#ff4860', t };
        p2.kos = 1;
        p2.lastBanner = { text: '$100,000!', subtext: '', color: '#ffd858', t };
        rawEvents.push({ type: 'forfeit', side: 1, winner: 2, t });
      } else {
        const p1Type = p1.currentPiece ? p1.currentPiece.type : lastTypeP1;
        const r1Lock = d1.tick(dt, t, (ev) => {
          if (ev === 'harddrop') { lastDropP1 = t; lastTypeP1 = p1Type; }
          rawEvents.push({ type: ev, side: 1, t });
        }, sab);
        applyLock(1, r1Lock, t);
        if (!checkRealWinner(t)) {
          const p2Type = p2.currentPiece ? p2.currentPiece.type : lastTypeP2;
          const r2Lock = d2.tick(dt, t, (ev) => {
            if (ev === 'harddrop') { lastDropP2 = t; lastTypeP2 = p2Type; }
            rawEvents.push({ type: ev, side: 2, t });
          }, false);
          applyLock(2, r2Lock, t);
          checkRealWinner(t);
        }
      }
    }
    bolts = bolts.filter((b) => t - b.t0 < b.dur);
    const s1 = p1.snapshot(), s2 = p2.snapshot();
    s1.hitAgo = +(t - lastHitP1).toFixed(3); s2.hitAgo = +(t - lastHitP2).toFixed(3);
    s1.clrAgo = +(t - lastClrP1).toFixed(3); s2.clrAgo = +(t - lastClrP2).toFixed(3);
    s1.dropAgo = +(t - lastDropP1).toFixed(3); s2.dropAgo = +(t - lastDropP2).toFixed(3);
    s1.lastPieceType = lastTypeP1; s2.lastPieceType = lastTypeP2;
    rawFrames.push({
      t, p1: s1, p2: s2,
      bolts: bolts.map((b) => ({ ...b })),
      forfeitPopup: (forceForfeitSec !== null && t >= forceForfeitSec - 0.72),
      forfeitConfirmed: (forceForfeitSec !== null && t >= forceForfeitSec),
    });
    if (winner !== null && t >= koTime + holdAfterKoSec) break;
  }
  return { winner, koTime, totalT: rawFrames[rawFrames.length - 1].t, rawFrames, rawEvents };
}

function sliceWindow60(run, windowDurSec) {
  const endT = run.totalT, startT = Math.max(0, endT - windowDurSec);
  const frames = [];
  for (const fr of run.rawFrames) {
    if (fr.t < startT - 1e-5) continue;
    const nt = +(fr.t - startT).toFixed(4);
    const sh = (o) => o ? { ...o, t: +(o.t - startT).toFixed(4) } : null;
    frames.push({
      t: nt,
      p1: { ...fr.p1, banner: sh(fr.p1.banner), clearFx: sh(fr.p1.clearFx) },
      p2: { ...fr.p2, banner: sh(fr.p2.banner), clearFx: sh(fr.p2.clearFx) },
      bolts: fr.bolts.map((b) => ({ ...b, t0: +(b.t0 - startT).toFixed(4) })),
      forfeitPopup: !!fr.forfeitPopup,
      forfeitConfirmed: !!fr.forfeitConfirmed,
    });
  }
  return {
    duration: +(frames[frames.length - 1].t).toFixed(2),
    fps: 60, winner: run.winner,
    winT: run.koTime !== null ? +(run.koTime - startT).toFixed(2) : null,
    frames,
    events: run.rawEvents.filter((e) => e.t >= startT - 1e-5).map((e) => ({ ...e, t: +(e.t - startT).toFixed(4) })),
  };
}

function findAuthenticOutcome(startSeed, wantWinner, p1Prof, p2Prof, banners) {
  for (let s = startSeed; s < startSeed + 40; s++) {
    const r = runAuthenticDuo60({
      seed: s, p1Prof, p2Prof,
      p1BoltColor: '#58f0ff', p2BoltColor: '#ff4860',
      p1WinBanner: banners[0], p2WinBanner: banners[1],
      holdAfterKoSec: 1.5, maxSec: 26,
    });
    if (r.winner === wantWinner && r.koTime !== null && r.koTime >= 4.5) {
      console.log(`  [seed ${s}] authentic winner=P${r.winner} koTime=${r.koTime.toFixed(2)}s`);
      return r;
    }
  }
  throw new Error(`No organic seed found for wantWinner=P${wantWinner} starting at ${startSeed}`);
}

console.log('=== SIMULATING PURE-MECHANICS 60 FPS CHOICES MATCHES (EPISODE 7) ===');
const rChoiceA = findAuthenticOutcome(1401, 2, 'easy', 'godly', ['NEW RECORD!', '999,980 — K.O.']);
const rChoiceD = runAuthenticDuo60({
  seed: 1455, p1Prof: 'godly', p2Prof: 'easy',
  p1BoltColor: '#ffd84a', p2BoltColor: '#a864ff',
  p1WinBanner: '$100,000!', p2WinBanner: 'FORFEITED!',
  sabotageStartSec: 4.0, forceForfeitSec: 5.8,
  holdAfterKoSec: 2.0, maxSec: 12,
});
console.log(`  [seed 1455] Choice D cat-sabotage winner=P${rChoiceD.winner} forfeitT=${rChoiceD.koTime.toFixed(2)}s`);

const output = {
  generatedAt: new Date().toISOString(),
  engineMode: 'pure-mechanics-60fps-choices-ep7',
  choiceA_oneTileSlip: sliceWindow60(rChoiceA, 7.2),
  choiceD_catForfeit:  sliceWindow60(rChoiceD, 7.8),
};

const outPath = path.join(SIM_DIR, 'matches-timeline.json');
fs.writeFileSync(outPath, JSON.stringify(output));
console.log(`[OK] Simulated Episode 7 Matches -> ${outPath} (${(fs.statSync(outPath).size / 1e6).toFixed(2)} MB)`);
for (const k of ['choiceA_oneTileSlip', 'choiceD_catForfeit']) {
  const m = output[k];
  console.log(`  ${k.padEnd(22)} winner=P${m.winner}  winT=${m.winT}s  ${m.frames.length} frames @ 60fps (${m.duration}s)`);
}
