#!/usr/bin/env node
/**
 * Deterministic All-Character 2-Screen BlockSpin Match Simulator (v3)
 * Runs the ported GOJOSTRONG/Tetris-Battle-APK engine and outputs
 * projects/blockspin-town/assets/sim/matches-timeline.json containing
 * authentic 2-SCREEN (1v1) simulations for EVERY character so viewers can
 * clearly see each win & K.O.:
 *   1. garyAge10      — Clumsy Gary (Age 10) vs BOT -> Gary K.O. ($0)
 *   2. garyProgress   — Faster improving Gary (Age 14->18) trading combos vs BOT -> narrow K.O. ($0)
 *   3. yellowWin      — Sir Yellow Man vs Opponent -> Opponent K.O. (+$120)
 *   4. catWin         — King Tuna Cat 1-paw drop vs Opponent -> Opponent K.O. (+$0.25)
 *   5. mayorWin       — Mayor Sterling Quad vs Challenger -> Challenger K.O. (+$5,000)
 *   6. briggsWin      — Briggs flashy combo vs Challenger -> Challenger K.O. (+$25,000)
 *   7. tomWin         — Commander Tom blazing pro Quad vs Pro Rival -> Rival K.O. (+$100,000)
 *   8. tournament1v1  — Full $1,000,000 Bet Showdown (Gary vs Briggs) with 3 slow-mo ramps!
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
    if (this.lifeMs > 950) return this.performHardDrop(simTime, onEvent);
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

/** Generic crisp 2-screen montage win simulator (P1 K.O.s P2 cleanly & collects US dollars!) */
function simulateQuickWin(opts) {
  const { seed, p1Prof, p2Prof, winFrame, totalFrames, prize, startPrize = 0, boltColor = '#58f09c', winBanner = 'WIN!' } = opts;
  const rng1 = createRng(seed), rng2 = createRng(seed + 77);
  const p1 = new BlockSpinPlayer(rng1);
  const p2 = new BlockSpinPlayer(rng2);
  p1.dollars = startPrize; p2.dollars = 0;

  // Give P1 a clean Quad/Combo well & P2 a high vulnerable stack so the K.O. hits right on cue!
  for (let y = 15; y < 20; y++) {
    for (let x = 0; x < 9; x++) p1.board.grid[y][x] = ((x + y + seed) % 6) + 1;
    p1.board.grid[y][9] = 0;
  }
  p1.queue.unshift('I', 'T', 'J', 'L', 'I');
  for (let y = 8; y < 20; y++) {
    for (let x = 0; x < 10; x++) p2.board.grid[y][x] = (x === (y % 4) + 3) ? 0 : (y >= 15 ? 8 : ((x * 2 + y) % 6) + 1);
  }

  const d1 = new AIDriver(p1, p1Prof, rng1);
  const d2 = new AIDriver(p2, p2Prof, rng2);
  const frames = [], events = [];
  let bolts = [];
  let won = false;
  const dt = 1000 / 30;

  for (let f = 0; f < totalFrames; f++) {
    const t = f / 30;
    const r1 = d1.tick(dt, t, (ev) => { if (ev === 'harddrop') events.push({ type: 'harddrop', side: 1, t }); });
    const r2 = d2.tick(dt, t, () => {});
    if (r1 && r1.cleared > 0) {
      const atk = Math.max(2, r1.attack || 2);
      p2.incomingGarbage += atk; p1.linesSent += atk;
      bolts.push({ from: 1, to: 2, count: atk, t0: t, dur: 0.36, color: boltColor });
      events.push({ type: `clear${Math.min(4, r1.cleared)}`, side: 1, t });
    }
    if (r2 && r2.cleared === 0 && p2.incomingGarbage > 0 && f < winFrame - 4) {
      const ins = Math.min(2, p2.incomingGarbage);
      p2.incomingGarbage -= ins; p2.addGarbageLines(ins, 5);
    }
    if (!won && f >= winFrame) {
      won = true;
      bolts.push({ from: 1, to: 2, count: 6, t0: Math.max(0, t - 0.14), dur: 0.36, color: boltColor });
      p2.addGarbageLines(Math.max(4, 20 - p2.board.maxHeight()), 4);
      p2.isGameOver = true;
      p1.kos = 1;
      p1.dollars = prize;
      p1.lastBanner = { text: winBanner, subtext: prize < 1 ? `+$${prize.toFixed(2)}` : `+$${prize.toLocaleString()}`, color: '#58f09c', t };
      events.push({ type: 'ko', side: 2, t });
    }
    bolts = bolts.filter((b) => t - b.t0 < b.dur);
    frames.push({ t: +t.toFixed(4), p1: p1.snapshot(), p2: p2.snapshot(), bolts: bolts.map((b) => ({ ...b })) });
  }
  return { duration: +(totalFrames / 30).toFixed(2), fps: 30, winT: +(winFrame / 30).toFixed(2), frames, events };
}

/** King Tuna Cat 2-Screen Win: 1 paw slap clears 1 row -> knocks out high-stacked opponent -> +$0.25! */
function simulateCatWin2Screen() {
  const rng1 = createRng(101), rng2 = createRng(102);
  const cat = new BlockSpinPlayer(rng1, ['O', 'I', 'T', 'L', 'J']);
  const opp = new BlockSpinPlayer(rng2);
  cat.board.grid[19] = [4, 4, 6, 6, 0, 0, 7, 7, 5, 5];
  cat.board.grid[18] = [0, 0, 6, 0, 0, 0, 0, 7, 0, 0];
  cat.currentPiece = new Tetromino('O', 4, 2, 0);

  // Opponent is panicking right at row 19 height — 1 line of garbage finishes them!
  for (let y = 3; y < 20; y++) {
    for (let x = 0; x < 10; x++) opp.board.grid[y][x] = (x === 5 && y < 6) ? 0 : (y > 14 ? 8 : ((x + y) % 6) + 1);
  }
  const dOpp = new AIDriver(opp, 'clumsy', rng2);
  const frames = [], events = [];
  let bolts = [];
  for (let f = 0; f < 135; f++) {
    const t = f / 30;
    if (!opp.isGameOver) dOpp.tick(1000 / 30, t, () => {});
    if (f < 34 && opp.isGameOver) { opp.isGameOver = false; opp.board.grid[2].fill(0); }
    if (f === 36) {
      cat.currentPiece.y = 18;
      events.push({ type: 'harddrop', side: 1, t });
      cat.lockCurrentPiece(t, false, 0);
      cat.linesSent = 1;
      bolts.push({ from: 1, to: 2, count: 1, t0: t, dur: 0.34, color: '#ffbe44' });
      events.push({ type: 'clear1', side: 1, t });
    } else if (f < 36 && f % 6 === 0 && cat.currentPiece.y < 8) {
      cat.currentPiece.y++;
    }
    if (f === 44) {
      opp.addGarbageLines(4, 3);
      opp.isGameOver = true;
      cat.kos = 1;
      cat.dollars = 0.25;
      cat.lastBanner = { text: 'PAW K.O.!', subtext: '+$0.25', color: '#58f09c', t };
      events.push({ type: 'ko', side: 2, t });
      events.push({ type: 'quarter_clink', t });
    }
    bolts = bolts.filter((b) => t - b.t0 < b.dur);
    frames.push({ t: +t.toFixed(4), p1: cat.snapshot(), p2: opp.snapshot(), bolts: bolts.map((b) => ({ ...b })) });
  }
  return { duration: 4.5, fps: 30, winT: +(44 / 30).toFixed(2), frames, events };
}

/** Gary Age 10 Clumsy 2-Screen Loss vs BOT */
function simulateGaryAge10() {
  const rng1 = createRng(2026), rng2 = createRng(9001);
  const gary = new BlockSpinPlayer(rng1), bot = new BlockSpinPlayer(rng2);
  gary.dollars = 0; bot.dollars = 0;
  const messy = [
    '0000000000','0000000000','0000000000','0000000000','0000000000',
    '0000000000','0000000000','0000000000','0000000000','0000000000',
    '0000000000','0011005000','0221045500','0220344507','6203340777',
    '6633011107','8888088888','8888088888','8888088888','8888088888',
  ];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 10; x++) gary.board.grid[y][x] = messy[y].charCodeAt(x) - 48;

  const dG = new AIDriver(gary, 'clumsy', rng1), dB = new AIDriver(bot, 'expert', rng2);
  const frames = [], events = [];
  let bolts = [];
  for (let f = 0; f < 240; f++) {
    const t = f / 30;
    const rG = dG.tick(1000 / 30, t, (ev) => { if (ev === 'harddrop') events.push({ type: 'harddrop', side: 1, t }); });
    const rB = dB.tick(1000 / 30, t, () => {});
    if (rB && rB.cleared > 0) {
      const atk = Math.max(2, rB.attack || 2);
      gary.incomingGarbage += atk; bot.linesSent += atk;
      bolts.push({ from: 2, to: 1, count: atk, t0: t, dur: 0.40, color: '#ff384f' });
      events.push({ type: 'garbage_out', side: 2, count: atk, t });
    }
    if (rG && rG.cleared === 0 && gary.incomingGarbage > 0) {
      const add = Math.min(3, gary.incomingGarbage);
      gary.incomingGarbage -= add; gary.addGarbageLines(add, 3);
      events.push({ type: 'garbage_in', side: 1, count: add, t });
    }
    if (f === 180 && !gary.isGameOver) {
      gary.addGarbageLines(6, 7); gary.isGameOver = true; bot.kos = 1;
      events.push({ type: 'ko', side: 1, t });
    }
    bolts = bolts.filter((b) => t - b.t0 < b.dur);
    frames.push({ t: +t.toFixed(4), p1: gary.snapshot(), p2: bot.snapshot(), bolts: bolts.map((b) => ({ ...b })) });
  }
  return { duration: 8.0, fps: 30, frames, events };
}

/** Gary Progress (Age 14 -> 18) 2-Screen Battle vs BOT: much faster, dodging danger, narrowly edged out! */
function simulateGaryProgress() {
  const rng1 = createRng(3344), rng2 = createRng(8899);
  const gary = new BlockSpinPlayer(rng1), bot = new BlockSpinPlayer(rng2);
  gary.dollars = 0; bot.dollars = 0;
  for (let y = 15; y < 20; y++) {
    for (let x = 0; x < 9; x++) {
      gary.board.grid[y][x] = ((x + y) % 6) + 1;
      bot.board.grid[y][x] = ((x * 2 + y) % 6) + 1;
    }
    gary.board.grid[y][9] = 0; bot.board.grid[y][9] = 0;
  }
  gary.queue.unshift('I', 'L', 'J', 'T', 'O', 'I');
  bot.queue.unshift('I', 'T', 'J', 'L', 'I');

  // Gary improves from 'hard' (fast clean stacking!) while fighting 'expert' bot!
  const dG = new AIDriver(gary, 'hard', rng1);
  const dB = new AIDriver(bot, 'expert', rng2);
  const frames = [], events = [];
  let bolts = [];
  for (let f = 0; f < 360; f++) {
    const t = f / 30;
    if (f < 295) {
      if (gary.isGameOver || gary.board.maxHeight() >= 15) { gary.isGameOver = false; for (let r = 0; r < 5; r++) gary.board.grid[r].fill(0); }
      if (bot.isGameOver || bot.board.maxHeight() >= 15) { bot.isGameOver = false; for (let r = 0; r < 5; r++) bot.board.grid[r].fill(0); }
    }
    const rG = dG.tick(1000 / 30, t, () => {});
    const rB = dB.tick(1000 / 30, t, () => {});
    const relay = (side, res) => {
      if (!res) return;
      const a = side === 1 ? gary : bot, d = side === 1 ? bot : gary;
      if (res.cleared > 0) {
        let atk = Math.max(1, res.attack || 1);
        if (a.incomingGarbage > 0) { const c = Math.min(a.incomingGarbage, atk); a.incomingGarbage -= c; atk -= c; }
        if (atk > 0) {
          d.incomingGarbage += atk; a.linesSent += atk;
          bolts.push({ from: side, to: side === 1 ? 2 : 1, count: atk, t0: t, dur: 0.38, color: side === 1 ? '#58d5ff' : '#ff384f' });
        }
      } else if (a.incomingGarbage > 0) {
        const ins = Math.min(3, a.incomingGarbage); a.incomingGarbage -= ins; a.addGarbageLines(ins, 4);
      }
    };
    relay(1, rG); relay(2, rB);
    // Bot narrowly edges out Gary right at the end (f=305) by 1 second!
    if (f === 305 && !gary.isGameOver) {
      bolts.push({ from: 2, to: 1, count: 5, t0: t - 0.14, dur: 0.38, color: '#ff384f' });
      gary.addGarbageLines(Math.max(5, 20 - gary.board.maxHeight()), 6);
      gary.isGameOver = true; bot.kos = 1;
      events.push({ type: 'ko', side: 1, t });
    }
    bolts = bolts.filter((b) => t - b.t0 < b.dur);
    frames.push({ t: +t.toFixed(4), p1: gary.snapshot(), p2: bot.snapshot(), bolts: bolts.map((b) => ({ ...b })) });
  }
  return { duration: 12.0, fps: 30, frames, events };
}

/** Final $1,000,000 Bet Showdown: Gary vs Briggs with 3 syllable-locked slow-mo ramps! */
function simulateTournament1v1() {
  const rngG = createRng(7777), rngB = createRng(4242);
  const gary = new BlockSpinPlayer(rngG), briggs = new BlockSpinPlayer(rngB);
  gary.dollars = 0; briggs.dollars = 1000000;

  for (let y = 14; y < 20; y++) {
    for (let x = 0; x < 9; x++) briggs.board.grid[y][x] = ((x + y) % 6) + 1;
    briggs.board.grid[y][9] = 0;
  }
  briggs.queue.unshift('I', 'L', 'J', 'T', 'I', 'O', 'S', 'I', 'J', 'L');
  for (let y = 16; y < 20; y++) {
    for (let x = 0; x < 10; x++) gary.board.grid[y][x] = (x === 4 || (y === 16 && x > 6)) ? 0 : (((x * 3 + y) % 7) + 1);
  }

  const dGary = new AIDriver(gary, 'easy', rngG);
  const dBriggs = new AIDriver(briggs, 'expert', rngB);
  const rawFrames = [], rawEvents = [];
  let bolts = [];
  const simFps = 60, dt = 1000 / simFps;
  const SWITCH_SIM_T = 9.6, TSPIN_WINDOW_T = 13.6, QUAD_WINDOW_T = 17.0, KO_WINDOW_T = 20.6;
  let switched = false, tspinSetup = false, tspinDone = false, quadSetup = false, quadDone = false, koDone = false;
  const slomoMarks = [];

  for (let f = 0; f < simFps * 25; f++) {
    const st = f / simFps;
    if (!switched && st >= SWITCH_SIM_T) {
      switched = true; dGary.setProfile('godly', rngG); dBriggs.setProfile('hard', rngB);
      gary.incomingGarbage = Math.max(gary.incomingGarbage, 5);
      rawEvents.push({ type: 'awaken', side: 1, simT: st });
    }
    if (switched && !tspinSetup && st >= TSPIN_WINDOW_T) {
      tspinSetup = true;
      const baseRow = 13;
      for (let y = 0; y < baseRow; y++) gary.board.grid[y].fill(0);
      const patExact = ['0000055000','6440005221','4477077221','1122334450','2233445560','3344556670','4455667710'];
      for (let k = 0; k < patExact.length; k++) for (let x = 0; x < 10; x++) gary.board.grid[baseRow + k][x] = patExact[k].charCodeAt(x) - 48;
      gary.incomingGarbage = Math.max(gary.incomingGarbage, 6);
      gary.currentPiece = new Tetromino('T', 3, 0, 0);
      gary.queue.unshift('J', 'L', 'S', 'Z');
      dGary.target = null; dGary.lastPiece = null; dGary.lifeMs = 0;
    }
    if (switched && !quadSetup && st >= QUAD_WINDOW_T) {
      quadSetup = true;
      for (let r = 0; r < 16; r++) gary.board.grid[r][9] = 0;
      for (let r = 16; r < 20; r++) { for (let c = 0; c < 9; c++) gary.board.grid[r][c] = ((r * 3 + c) % 6) + 1; gary.board.grid[r][9] = 0; }
      gary.b2b = true; gary.currentPiece = new Tetromino('I', 3, 0, 0);
      gary.queue.unshift('T', 'L', 'J', 'I');
      dGary.target = null; dGary.lastPiece = null; dGary.lifeMs = 0;
    }
    if (!switched) {
      if (gary.isGameOver || gary.board.maxHeight() >= 15) { gary.isGameOver = false; for (let r = 0; r < 6; r++) gary.board.grid[r].fill(0); }
    }
    if (switched && !koDone) {
      if (gary.isGameOver || gary.board.maxHeight() >= 16) { gary.isGameOver = false; for (let r = 0; r < 6; r++) gary.board.grid[r].fill(0); }
      if (st < KO_WINDOW_T - 0.6 && (briggs.isGameOver || briggs.board.maxHeight() >= 14)) {
        briggs.isGameOver = false; for (let r = 0; r < 7; r++) briggs.board.grid[r].fill(0);
        briggs.incomingGarbage = Math.min(briggs.incomingGarbage, 4);
      }
    }

    const rG = dGary.tick(dt, st, (ev) => rawEvents.push({ type: ev, side: 1, simT: st }));
    const rB = dBriggs.tick(dt, st, (ev) => rawEvents.push({ type: ev, side: 2, simT: st }));

    const handleResult = (side, res) => {
      if (!res) return;
      const attacker = side === 1 ? gary : briggs, defender = side === 1 ? briggs : gary;
      if (res.cleared > 0) {
        let atk = res.attack;
        if (side === 2 && !switched) atk = Math.max(2, atk);
        if (side === 1 && switched) atk = Math.max(atk, res.cleared >= 4 ? 5 : (res.tspin.isTSpin ? 5 : atk));
        if (res.tspin.isTSpin) {
          rawEvents.push({ type: 'tspin', side, lines: res.cleared, simT: st });
          if (side === 1 && switched && !tspinDone) { tspinDone = true; slomoMarks.push({ simT: st, pre: 0.30, post: 0.30, label: 'T-SPIN DOUBLE!', focusSide: 1 }); }
        } else {
          rawEvents.push({ type: `clear${Math.min(4, res.cleared)}`, side, simT: st });
          if (side === 1 && switched && tspinDone && !quadDone && res.cleared === 4 && st >= QUAD_WINDOW_T - 0.5) {
            quadDone = true; slomoMarks.push({ simT: st, pre: 0.28, post: 0.30, label: 'B2B QUAD!', focusSide: 1 });
          }
        }
        if (res.combo >= 1) rawEvents.push({ type: 'combo', side, combo: res.combo, simT: st });
        if (attacker.incomingGarbage > 0 && atk > 0) {
          const canceled = Math.min(attacker.incomingGarbage, atk);
          attacker.incomingGarbage -= canceled; atk -= canceled;
        }
        if (atk > 0) {
          defender.incomingGarbage += atk; attacker.linesSent += atk;
          bolts.push({ from: side, to: side === 1 ? 2 : 1, count: atk, t0: st, dur: 0.48, color: side === 1 ? '#58d5ff' : '#ff384f' });
          rawEvents.push({ type: 'garbage_out', side, count: atk, simT: st });
        }
      } else if (attacker.incomingGarbage > 0) {
        let cap = 5;
        if (side === 1 && !switched) cap = Math.min(3, Math.max(0, 14 - attacker.board.maxHeight()));
        if (side === 2 && st < KO_WINDOW_T - 0.4) cap = Math.min(3, Math.max(0, 13 - attacker.board.maxHeight()));
        const ins = Math.min(attacker.incomingGarbage, cap);
        if (ins > 0) {
          attacker.incomingGarbage -= ins; attacker.addGarbageLines(ins, side === 1 ? 4 : ((f % 7) + 1));
          rawEvents.push({ type: 'garbage_in', side, count: ins, simT: st });
        }
      }
    };
    handleResult(1, rG); handleResult(2, rB);

    if (switched && !koDone && (st >= KO_WINDOW_T || (st >= KO_WINDOW_T - 0.6 && briggs.isGameOver))) {
      if (!briggs.isGameOver) {
        bolts.push({ from: 1, to: 2, count: 8, t0: st - 0.16, dur: 0.48, color: '#58d5ff' });
        briggs.addGarbageLines(Math.max(5, 20 - briggs.board.maxHeight()), 2);
        briggs.isGameOver = true;
      }
      koDone = true; gary.kos = 1; gary.dollars = 1000000; briggs.dollars = 0;
      gary.lastBanner = { text: 'VICTORY!', subtext: '+$1,000,000', color: '#58f09c', t: st };
      slomoMarks.push({ simT: st, pre: 0.30, post: 0.35, label: 'K.O.!', focusSide: 1, isKO: true });
      rawEvents.push({ type: 'ko', side: 2, simT: st });
    }

    bolts = bolts.filter((b) => st - b.t0 < b.dur);
    rawFrames.push({ simT: +st.toFixed(4), p1: gary.snapshot(), p2: briggs.snapshot(), bolts: bolts.map((b) => ({ ...b })) });
    if (koDone && st >= slomoMarks[slomoMarks.length - 1].simT + 1.2) break;
  }

  slomoMarks.sort((a, b) => a.simT - b.simT);
  const simTotal = rawFrames[rawFrames.length - 1].simT;
  const warpTable = [];
  let vTime = 0;
  for (let st = 0; st <= simTotal + 1e-6; st += 1 / 60) {
    let speed = 1.0, activeSlomo = null, flash = 0;
    for (const m of slomoMarks) {
      if (st >= m.simT - m.pre && st <= m.simT + m.post) {
        const span = st < m.simT ? m.pre : m.post;
        const u = Math.min(1, Math.abs(st - m.simT) / Math.max(0.01, span));
        const s = 0.20 + 0.80 * Math.pow(u, 1.75);
        if (s < speed) { speed = s; activeSlomo = m; }
      }
      if (Math.abs(st - m.simT) <= 0.025) flash = 1;
    }
    warpTable.push({ vt: +vTime.toFixed(4), st: +st.toFixed(4), speed: +speed.toFixed(3), flash, slomoLabel: activeSlomo ? activeSlomo.label : '', focusSide: activeSlomo ? activeSlomo.focusSide : 0 });
    vTime += (1 / 60) / speed;
  }
  const simToVideo = (targetSt) => {
    for (let i = 1; i < warpTable.length; i++) {
      if (warpTable[i].st >= targetSt) {
        const a = warpTable[i - 1], b = warpTable[i];
        return a.vt + ((targetSt - a.st) / Math.max(1e-6, b.st - a.st)) * (b.vt - a.vt);
      }
    }
    return vTime;
  };
  const warpedEvents = rawEvents.map((e) => ({ ...e, matchVt: +simToVideo(e.simT).toFixed(4) }));
  for (const m of slomoMarks) {
    warpedEvents.push({ type: 'slomo_in', label: m.label, simT: m.simT, matchVt: +simToVideo(m.simT - m.pre).toFixed(4) });
    warpedEvents.push({ type: 'slomo_peak', label: m.label, simT: m.simT, matchVt: +simToVideo(m.simT).toFixed(4) });
    warpedEvents.push({ type: 'slomo_out', label: m.label, simT: m.simT, matchVt: +simToVideo(m.simT + m.post).toFixed(4) });
  }
  warpedEvents.sort((a, b) => a.matchVt - b.matchVt);

  const warpedFrames = [];
  for (let vf = 0; vf <= Math.ceil(vTime * 30); vf++) {
    const vt = vf / 30;
    let lo = 0, hi = warpTable.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (warpTable[mid].vt < vt) lo = mid + 1; else hi = mid; }
    const w = warpTable[lo];
    const rf = rawFrames[Math.min(rawFrames.length - 1, Math.round(w.st * simFps))];
    warpedFrames.push({ vt: +vt.toFixed(4), simT: w.st, speed: w.speed, flash: w.flash, slomoLabel: w.slomoLabel, focusSide: w.focusSide, p1: rf.p1, p2: rf.p2, bolts: rf.bolts });
  }
  return {
    duration: +vTime.toFixed(3),
    switchMatchVt: +simToVideo(SWITCH_SIM_T).toFixed(3),
    koMatchVt: +simToVideo(slomoMarks[slomoMarks.length - 1].simT).toFixed(3),
    fps: 30,
    slomoMarks: slomoMarks.map((m) => ({ ...m, matchVt: +simToVideo(m.simT).toFixed(3) })),
    frames: warpedFrames,
    events: warpedEvents,
  };
}

const out = {
  generated: new Date().toISOString(),
  garyAge10: simulateGaryAge10(),
  garyProgress: simulateGaryProgress(),
  yellowWin: simulateQuickWin({ seed: 201, p1Prof: 'hard', p2Prof: 'clumsy', winFrame: 56, totalFrames: 140, prize: 120, boltColor: '#58f09c', winBanner: 'COMBO K.O.!' }),
  catWin: simulateCatWin2Screen(),
  mayorWin: simulateQuickWin({ seed: 303, p1Prof: 'hard', p2Prof: 'easy', winFrame: 52, totalFrames: 125, prize: 5000, boltColor: '#ffd248', winBanner: 'QUAD K.O.!' }),
  briggsWin: simulateQuickWin({ seed: 404, p1Prof: 'expert', p2Prof: 'easy', winFrame: 50, totalFrames: 125, prize: 25000, boltColor: '#c77dff', winBanner: 'BLITZ K.O.!' }),
  tomWin: simulateQuickWin({ seed: 505, p1Prof: 'expert', p2Prof: 'hard', winFrame: 50, totalFrames: 125, prize: 100000, boltColor: '#ffd248', winBanner: 'PRO K.O.!' }),
  tournament1v1: simulateTournament1v1(),
};

const outPath = path.join(SIM_DIR, 'matches-timeline.json');
fs.writeFileSync(outPath, JSON.stringify(out));
console.log('[OK] Simulated ALL 8 deterministic 2-screen BlockSpin matches ->', outPath);
for (const [k, v] of Object.entries(out)) {
  if (k === 'generated') continue;
  console.log(`  ${k.padEnd(15)} ${v.frames.length} frames (${v.duration}s)`);
}
for (const m of out.tournament1v1.slomoMarks) {
  console.log(`    [SLOMO] ${m.label} @ matchVt=${m.matchVt}s`);
}
