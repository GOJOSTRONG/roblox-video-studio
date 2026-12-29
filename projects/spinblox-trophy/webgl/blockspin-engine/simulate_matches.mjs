#!/usr/bin/env node
/**
 * 100% Pure-Mechanics 60 FPS Spin Blox Grand Finals Simulator (Episode 8: spinblox-trophy)
 * Runs verbatim GOJOSTRONG/Tetris-Battle-APK (engine.js) at NATIVE 60 FPS from empty 20x10 boards!
 *
 * Match: `grandFinalsRigged`
 *   - 1.2s in: Briggs injects 5 gray junk rows straight up Gary's board while Gary plays slow one-handed!
 *   - 5.5s in: Gary locks in (`godly` profile) while Briggs panics (`easy` profile), chaining massive
 *     cyan attack bolts across the board until Briggs organically TOPS OUT (`winner = 1 / GARY`)!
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
  setProfile(profile, rng) {
    this.ai = new AIPlayer(profile, rng);
  }
  tick(dtMs, simTime, onEvent, speedScale = 1.0) {
    const pl = this.player;
    if (pl.isGameOver || !pl.currentPiece) return null;
    if (pl.currentPiece !== this.lastPiece || !this.target) {
      this.lastPiece = pl.currentPiece;
      this.target = this.ai.findBestMove(pl.board, pl.currentPiece, new Tetromino(pl.queue[0]));
      this.state = 'STEER'; this.moveTimer = 0; this.dropTimer = 0;
      this.rotFails = 0; this.moveFails = 0; this.lifeMs = 0;
    }
    this.lifeMs += dtMs;
    if (this.lifeMs > 1100 * speedScale) return this.performHardDrop(simTime, onEvent);
    if (this.state === 'STEER') {
      this.moveTimer += dtMs;
      if (this.moveTimer < this.ai.config.moveDelayMs * speedScale) return null;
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
      if (this.dropTimer >= this.ai.config.dropDelayMs * speedScale) return this.performHardDrop(simTime, onEvent);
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

function runGrandFinals(seed) {
  const r1 = createRng(seed), r2 = createRng(seed * 31 + 17);
  const p1 = new BlockSpinPlayer(r1); // GARY
  const p2 = new BlockSpinPlayer(r2); // BRIGGS
  const d1 = new AIDriver(p1, 'easy', r1);
  const d2 = new AIDriver(p2, 'medium', r2);

  const fps = 60, dt = 1000 / fps;
  const frames = [], events = [];
  let bolts = [];
  let winner = null, koTime = null;
  let garbageInjected = false, unlocked = false;
  let bigClears = 0;
  let lastHitP1 = -9, lastHitP2 = -9, lastClrP1 = -9, lastClrP2 = -9;
  let lastDropP1 = -9, lastDropP2 = -9, lastTypeP1 = 'T', lastTypeP2 = 'I';

  const applyLock = (side, res, t) => {
    if (!res) return;
    const attacker = side === 1 ? p1 : p2;
    const defender = side === 1 ? p2 : p1;
    if (res.cleared > 0) {
      if (side === 1) {
        lastClrP1 = t;
        if (res.cleared >= 2) bigClears++;
      } else {
        lastClrP2 = t;
      }
      let atk = res.attack;
      events.push({ type: 'clear', side: side === 1 ? 'left' : 'right', lines: res.cleared, atk, t: +t.toFixed(3) });
      if (attacker.incomingGarbage > 0 && atk > 0) {
        const c = Math.min(attacker.incomingGarbage, atk);
        attacker.incomingGarbage -= c;
        atk -= c;
      }
      if (atk > 0) {
        defender.incomingGarbage += atk;
        attacker.linesSent += atk;
        bolts.push({ from: side, to: side === 1 ? 2 : 1, count: atk, t0: t, dur: 0.44, color: side === 1 ? '#58f0ff' : '#ff4860' });
        events.push({ type: 'garbage_out', side: side === 1 ? 'left' : 'right', count: atk, t: +t.toFixed(3) });
      }
    } else if (attacker.incomingGarbage > 0) {
      const ins = Math.min(8, attacker.incomingGarbage);
      attacker.incomingGarbage -= ins;
      attacker.addGarbageLines(ins);
      if (side === 1) lastHitP1 = t; else lastHitP2 = t;
      events.push({ type: 'garbage_in', side: side === 1 ? 'left' : 'right', count: ins, t: +t.toFixed(3) });
    }
  };

  for (let f = 0; f < fps * 28; f++) {
    const t = +(f / fps).toFixed(4);

    if (!garbageInjected && t >= 1.2) {
      garbageInjected = true;
      p1.addGarbageLines(5);
      lastHitP1 = t;
      p1.lastBanner = { text: 'RIGGED +5!', subtext: 'RULE #42', color: '#ff4860', t };
      events.push({ type: 'rigged_junk', side: 'left', rows: 5, t: +t.toFixed(3) });
    }
    if (!unlocked && t >= 5.5) {
      unlocked = true;
      d1.setProfile('godly', createRng(seed + 999));
      d2.setProfile('easy', createRng(seed + 555));
      p1.lastBanner = { text: 'LOCKED IN!', subtext: 'ONE HAND', color: '#58f0ff', t };
      events.push({ type: 'lock_in', side: 'left', t: +t.toFixed(3) });
    }

    if (winner === null) {
      const t1 = p1.currentPiece ? p1.currentPiece.type : lastTypeP1;
      const r1Lock = d1.tick(dt, t, (ev) => {
        if (ev === 'harddrop') { lastDropP1 = t; lastTypeP1 = t1; events.push({ type: 'harddrop', side: 'left', t: +t.toFixed(3) }); }
      }, unlocked ? 0.85 : 1.75);
      applyLock(1, r1Lock, t);

      if (!p1.isGameOver && !p2.isGameOver) {
        const t2 = p2.currentPiece ? p2.currentPiece.type : lastTypeP2;
        const r2Lock = d2.tick(dt, t, (ev) => {
          if (ev === 'harddrop') { lastDropP2 = t; lastTypeP2 = t2; events.push({ type: 'harddrop', side: 'right', t: +t.toFixed(3) }); }
        }, unlocked ? 1.55 : 0.95);
        applyLock(2, r2Lock, t);
      }

      if (p2.isGameOver && !p1.isGameOver) {
        winner = 1; koTime = t;
        p1.kos = 1;
        p1.lastBanner = { text: 'K.O.!', subtext: 'RULE #43?!', color: '#ffd858', t };
        p2.lastBanner = { text: 'TOP OUT!', subtext: 'RULE #43!', color: '#ff4860', t };
        events.push({ type: 'ko', winner: 'gary', loser: 'briggs', t: +t.toFixed(3) });
      } else if (p1.isGameOver) {
        winner = 2; koTime = t;
        break;
      }
    }

    bolts = bolts.filter((b) => t - b.t0 < b.dur);
    const s1 = p1.snapshot(), s2 = p2.snapshot();
    s1.hitAgo = +(t - lastHitP1).toFixed(3); s2.hitAgo = +(t - lastHitP2).toFixed(3);
    s1.clrAgo = +(t - lastClrP1).toFixed(3); s2.clrAgo = +(t - lastClrP2).toFixed(3);
    s1.dropAgo = +(t - lastDropP1).toFixed(3); s2.dropAgo = +(t - lastDropP2).toFixed(3);
    s1.lastPieceType = lastTypeP1; s2.lastPieceType = lastTypeP2;
    frames.push({ t, p1: s1, p2: s2, bolts: bolts.map((b) => ({ ...b })) });

    if (winner !== null && t >= koTime + 1.4) break;
  }

  return {
    seed,
    winner: winner === 1 ? 'gary' : 'other',
    duration: +(frames[frames.length - 1]?.t || 0).toFixed(2),
    koTime: koTime !== null ? +koTime.toFixed(2) : null,
    bigClears,
    garyLines: p1.linesCleared,
    garyScore: p1.score,
    briggsScore: p2.score,
    fps: 60,
    events,
    frames,
  };
}

let best = null;
for (let s = 101; s <= 340; s++) {
  const m = runGrandFinals(s);
  if (m.winner === 'gary' && m.koTime !== null && m.koTime >= 12.0 && m.koTime <= 24.0 && m.bigClears >= 3) {
    if (!best || m.bigClears > best.bigClears) best = m;
    if (m.bigClears >= 5 && m.koTime >= 14.5 && m.koTime <= 21.5) break;
  }
}
if (!best) throw new Error('Could not find qualifying pure-mechanics Grand Finals seed!');

const outPath = path.join(SIM_DIR, 'matches-timeline.json');
fs.writeFileSync(outPath, JSON.stringify({ fps: 60, matches: { grandFinalsRigged: best } }));
const szMB = (fs.statSync(outPath).size / 1048576).toFixed(2);
console.log(
  `[OK] grandFinalsRigged (seed=${best.seed}) | winner=${best.winner} | koTime=${best.koTime}s | ` +
  `dur=${best.duration}s | bigClears=${best.bigClears} | garyLines=${best.garyLines} | ` +
  `events=${best.events.length} | frames=${best.frames.length} (${szMB} MB)`
);
