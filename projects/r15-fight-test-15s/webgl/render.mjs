// Parallel 20-VM Shard, 18-Panel Turnaround & 27-Panel Contact/Landing Gate 2 Renderer
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TURNAROUND_SHEET_1, TURNAROUND_SHEET_2 } from './turnaround.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJ_DIR = path.resolve(__dirname, '..');
const STUDIO_DIR = path.resolve(PROJ_DIR, '..', '..');
const LOCAL_NM = path.join(__dirname, 'node_modules');
const QC_DIR = path.join(PROJ_DIR, 'qc');
fs.mkdirSync(QC_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
};

function startServer(port = 0) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      let filePath = null;
      if (urlPath === '/' || urlPath === '/index.html') filePath = path.join(__dirname, 'index.html');
      else if (urlPath.startsWith('/node_modules/')) filePath = path.join(LOCAL_NM, urlPath.slice('/node_modules/'.length));
      else if (urlPath.startsWith('/assets/') || urlPath.startsWith('/projects/')) {
        const rootCandidate = path.join(STUDIO_DIR, urlPath.slice(1));
        const projCandidate = path.join(PROJ_DIR, urlPath.slice(1));
        filePath = fs.existsSync(rootCandidate) ? rootCandidate : projCandidate;
      } else {
        filePath = path.resolve(__dirname, urlPath.replace(/^\/+/, ''));
      }
      if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404); res.end('Not found: ' + urlPath); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(port, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function findChrome() {
  for (const c of [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (c && fs.existsSync(c)) return c;
  }
  throw new Error('Chrome not found');
}

function buildChromeArgs() {
  return [
    '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--enable-webgl', '--ignore-gpu-blocklist', '--window-size=1080,1920',
  ];
}

async function openScenePage(browser, port, query = '') {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('[pageerror]', e));
  await page.goto(`http://127.0.0.1:${port}/index.html${query}`, { waitUntil: 'networkidle0', timeout: 120000 });
  await page.waitForFunction(() => window.SCENE_READY || window.SCENE_ERROR, { timeout: 120000 });
  const err = await page.evaluate(() => window.SCENE_ERROR);
  if (err) throw new Error('Scene init failed:\n' + err);
  return page;
}

async function tile9(tmpFiles, outSheet) {
  const ffArgs = ['-y', '-loglevel', 'error'];
  for (const f of tmpFiles) ffArgs.push('-i', f);
  ffArgs.push(
    '-filter_complex',
    '[0:v]scale=360:640[v0];[1:v]scale=360:640[v1];[2:v]scale=360:640[v2];' +
    '[3:v]scale=360:640[v3];[4:v]scale=360:640[v4];[5:v]scale=360:640[v5];' +
    '[6:v]scale=360:640[v6];[7:v]scale=360:640[v7];[8:v]scale=360:640[v8];' +
    '[v0][v1][v2]hstack=inputs=3[r0];[v3][v4][v5]hstack=inputs=3[r1];[v6][v7][v8]hstack=inputs=3[r2];' +
    '[r0][r1][r2]vstack=inputs=3[out]',
    '-map', '[out]', '-frames:v', '1', outSheet,
  );
  await new Promise((res, rej) => {
    const p = spawn('ffmpeg', ffArgs, { stdio: 'inherit' });
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg sheet failed ' + c))));
  });
  for (const f of tmpFiles) fs.unlinkSync(f);
}

async function renderTurnaroundGrid(page, presets, outSheet) {
  const tmpFiles = [];
  for (let i = 0; i < presets.length; i++) {
    const p = presets[i];
    const t0 = Date.now();
    const b64 = await page.evaluate((id) => window.renderTurnaroundJpg(id, 0.94), p.id);
    const dt = Date.now() - t0;
    const f = path.join(QC_DIR, `_ta_${path.basename(outSheet)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    tmpFiles.push(f);
    console.log(`  [TURNAROUND] ${i + 1}/9 ${p.id} (${dt}ms) — ${p.label}`);
  }
  await tile9(tmpFiles, outSheet);
  console.log(`[DONE] ${outSheet}`);
}

async function renderGrid3x3(page, picks, outSheet) {
  const tmpFiles = [];
  let clearCount = 0;
  let clipCount = 0;
  let totalMs = 0;
  for (let i = 0; i < picks.length; i++) {
    const [lbl, ts] = picks[i];
    const t0 = Date.now();
    const audit = await page.evaluate((t) => window.auditCameraSightline(t), ts);
    const b64 = await page.evaluate((t) => window.renderFrameJpg(t, 0.94), ts);
    const dt = Date.now() - t0;
    totalMs += dt;
    const f = path.join(QC_DIR, `_g2_${path.basename(outSheet)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    tmpFiles.push(f);
    if (audit.clear) clearCount++;
    if (audit.floorClip) clipCount++;
    const tag = audit.clear ? '[CLEAR]' : `[OCCLUDED:${audit.hit}]`;
    const clipTag = audit.floorClip ? '[FLOOR_CLIP!]' : '[FLOOR_OK]';
    console.log(
      `  [QA] ${i + 1}/9 f=${Math.round(ts * 60)} (${ts.toFixed(3)}s, ${dt}ms) ${tag} ${clipTag} ` +
      `azY=${audit.azureSoleMinY} crY=${audit.crimsonSoleMinY} face=${audit.azExpr}/${audit.crExpr} ` +
      `bank=${audit.bankRollDeg}deg shake=${audit.shakeEnergy} (${lbl})`,
    );
  }
  await tile9(tmpFiles, outSheet);
  const avgMs = Math.round(totalMs / picks.length);
  console.log(`[DONE] ${outSheet} (${clearCount}/9 CLEAR | ${clipCount} floor clips | avg ${avgMs}ms/frame)`);
  return { clearCount, clipCount, avgMs };
}

async function renderShard(puppeteer, chromePath, port, fps, f0, f1, outPath, query) {
  const browser = await puppeteer.launch({
    executablePath: chromePath, headless: 'new', protocolTimeout: 600000,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: buildChromeArgs(),
  });
  const count = f1 - f0;
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
    '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    outPath,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const t0 = Date.now();
  try {
    const page = await openScenePage(browser, port, query);
    for (let f = f0; f < f1; f++) {
      const b64 = await page.evaluate((ts) => window.renderFrameJpg(ts, 0.93), f / fps);
      const jpg = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
      const done = f - f0 + 1;
      if (done % 15 === 0 || done === count) {
        const elapsed = (Date.now() - t0) / 1000;
        const rate = done / Math.max(0.01, elapsed);
        const eta = Math.round((count - done) / Math.max(0.01, rate));
        console.log(`  [Shard] ${done}/${count} frames (${rate.toFixed(2)} fps, ETA ${eta}s)`);
      }
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));
  } finally {
    await browser.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const isGate2 = args.includes('--gate2');
  const fpsArg = args.find((a) => a.startsWith('--fps='));
  const fps = fpsArg ? Number(fpsArg.split('=')[1]) : 60;
  const glArg = args.find((a) => a.startsWith('--glscale='));
  const glscale = glArg ? Number(glArg.split('=')[1]) : 1.0;
  const fastShadow = args.includes('--fastshadow');
  const shardArg = args.find((a) => a.startsWith('--shard='));
  const outArg = args.find((a) => a.startsWith('--out='));
  const query = `?glscale=${glscale}${fastShadow ? '&fastshadow=1' : ''}`;

  const puppeteerMod = await import(pathToFileURL(path.join(LOCAL_NM, 'puppeteer-core', 'lib', 'esm', 'puppeteer', 'puppeteer-core.js')).href);
  const puppeteer = puppeteerMod.default || puppeteerMod;
  const chromePath = findChrome();
  const { server, port } = await startServer();

  try {
    if (isGate2) {
      const browser = await puppeteer.launch({
        executablePath: chromePath, headless: 'new', protocolTimeout: 300000,
        defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: buildChromeArgs(),
      });
      try {
        const page = await openScenePage(browser, port, query);

        // 1. CHARACTER TURNAROUND STILLS FIRST (Front, Side, Back, 3/4, Expressions, Two-Handed Grips!)
        console.log('\n=== STAGE 1: CHARACTER TURNAROUND STILLS (FRONT / SIDE / BACK / 3/4 / EXPRESSIONS / GRIPS) ===');
        await renderTurnaroundGrid(page, TURNAROUND_SHEET_1, path.join(QC_DIR, 'gate2-r15-turnaround-1.png'));
        await renderTurnaroundGrid(page, TURNAROUND_SHEET_2, path.join(QC_DIR, 'gate2-r15-turnaround-2.png'));

        // 2. FULL 900-FRAME FLOOR-CLIP + SWORD CONTACT + 180Hz SWEPT PENETRATION + CROSS-VM AUDIT
        console.log('\n=== AUTOMATED 900-FRAME FLOOR, BLADE-CONTACT, SWEPT PENETRATION & CROSS-VM AUDIT ===');
        const fullAudit = await page.evaluate(() => window.auditFullTimeline());
        console.log(JSON.stringify(fullAudit, null, 2));
        if (fullAudit.clipCount > 0) {
          throw new Error(`Floor clipping detected on ${fullAudit.clipCount} frames (worst=${fullAudit.worstSoleY} @ f=${fullAudit.worstFrame})`);
        }
        if (fullAudit.maxClashGap > 0.10) {
          throw new Error(`Sword clash contact gap too large: maxClashGap=${fullAudit.maxClashGap}`);
        }
        if (fullAudit.headPenetrations > 0 || fullAudit.torsoPenetrations > 0) {
          throw new Error(`Swept blade-body penetration detected: head=${fullAudit.headPenetrations} torso=${fullAudit.torsoPenetrations}`);
        }
        if (fullAudit.bladePassThroughs > 0) {
          throw new Error(`Swept blade-through-blade pass-through detected: count=${fullAudit.bladePassThroughs}`);
        }
        if (!fullAudit.crossVmBitIdentical) {
          throw new Error(`Cross-VM determinism failed! maxDrift=${fullAudit.crossVmMaxDrift}`);
        }
        if (fullAudit.lightHitShake !== 0 || fullAudit.flightShake !== 0 || fullAudit.heavyHitShake <= 0) {
          throw new Error(`Heavy-hit-only shake contract failed! light=${fullAudit.lightHitShake} flight=${fullAudit.flightShake} heavy=${fullAudit.heavyHitShake}`);
        }
        console.log(
          `[PASS] 900/900 ZERO FLOOR CLIP | MAX CLASH GAP=${fullAudit.maxClashGap} | ` +
          `0 HEAD/TORSO PEN | 0 BLADE PASS-THROUGH | BIT-IDENTICAL CROSS-VM!\n`,
        );

        // 2B. DEDICATED 9-PANEL CLASH CLOSE-UP PROOF SHEET (Sampled at fContact+2 inside hit-stop
        //     so radial sparks expand cleanly outward leaving bare steel-on-steel contact 100% visible!)
        console.log('=== RENDERING CLASH CLOSE-UP PROOF SHEET ===');
        const clashCloseups = [
          ['Clash1 HighBlock f161',   161 / 60, [ 0.2, 0.25, 4.4]],
          ['Clash1 Recoil f168',      168 / 60, [ 0.2, 0.20, 5.2]],
          ['Clash2 SideParry f254',   254 / 60, [ 0.1, 0.20, 4.4]],
          ['Clash3 LowDeflect f326',  326 / 60, [-0.1, 0.20, 4.4]],
          ['Clash4 DivingBlk f512',   512 / 60, [ 0.1, 0.25, 4.6]],
          ['Clash5 GrindEarly f595',  595 / 60, [-0.6, 0.20, 4.4]],
          ['Clash5 GrindShift f650',  650 / 60, [ 0.4, 0.20, 4.4]],
          ['Clash5 GuardBreak f701',  701 / 60, [ 0.6, 0.25, 4.5]],
          ['Finisher Cleave f815',    815 / 60, [ 0.2, 0.25, 4.8]],
        ];
        const cuTmp = [];
        for (let i = 0; i < clashCloseups.length; i++) {
          const [lbl, ts, off] = clashCloseups[i];
          const res = await page.evaluate(([t, o]) => window.renderClashCloseupJpg(t, o, true, 0.95), [ts, off]);
          const f = path.join(QC_DIR, `_cu_${i}.jpg`);
          fs.writeFileSync(f, Buffer.from(res.b64, 'base64'));
          cuTmp.push(f);
          console.log(
            `  [CLOSEUP] ${i + 1}/9 f=${Math.round(ts * 60)} (${lbl}) bladeDist=${res.bladeDist} ` +
            `uA=${res.uA} uB=${res.uB} mid=${JSON.stringify(res.midpoint)}`,
          );
        }
        const cuOut = path.join(QC_DIR, 'gate2-r15-clash-closeups.png');
        await tile9(cuTmp, cuOut);
        console.log(`[DONE] ${cuOut}\n`);

        // 3. CONTACT & LANDING SHEETS (Every Landing, Mid-Air Pose Shift, Clash, Push, Break & Finisher!)
        const sheet1 = [
          ['Drop1 Fast Fall',    42 / 60],
          ['Drop1 Foot Contact', 54 / 60],
          ['Drop1 Knee Bend',    69 / 60],
          ['Knockback Flail',   336 / 60],
          ['Knockback Tuck',    346 / 60],
          ['Knockback Brace',   356 / 60],
          ['Drop2 Foot Contact',361 / 60],
          ['Drop2 Knee Bend',   377 / 60],
          ['Leap Tuck->Coil',   490 / 60],
        ];
        const sheet2 = [
          ['Clash1 2H Ant',     152 / 60],
          ['Clash1 2H Contact', 159 / 60],
          ['Slash2 Lunge Hit',  252 / 60],
          ['Launch3 2H Hit',    324 / 60],
          ['Slam4 Dive Hit',    510 / 60],
          ['Drop3 Foot Contact',516 / 60],
          ['BladeLock Push 1',  590 / 60],
          ['BladeLock Push 2',  645 / 60],
          ['Guard Break Hit',   699 / 60],
        ];
        const sheet3 = [
          ['Guard Broken Open', 722 / 60],
          ['Finisher Dash Coil',798 / 60],
          ['Finisher 2f-Strike',812 / 60],
          ['Finisher Manga 1',  813 / 60],
          ['Finisher Color HS', 815 / 60],
          ['Finisher Overshoot',823 / 60],
          ['Red Defeat Flail',  831 / 60],
          ['Red Defeat Land',   841 / 60],
          ['Final Frame f894',  894 / 60],
        ];

        const r1 = await renderGrid3x3(page, sheet1, path.join(QC_DIR, 'gate2-r15-fight-test-15s-1.png'));
        const r2 = await renderGrid3x3(page, sheet2, path.join(QC_DIR, 'gate2-r15-fight-test-15s-2.png'));
        const r3 = await renderGrid3x3(page, sheet3, path.join(QC_DIR, 'gate2-r15-fight-test-15s-3.png'));
        console.log(`\n[GATE 2 SUMMARY] CLEAR=${r1.clearCount + r2.clearCount + r3.clearCount}/27 | CLIPS=${r1.clipCount + r2.clipCount + r3.clipCount} | avg=${Math.round((r1.avgMs + r2.avgMs + r3.avgMs) / 3)}ms/frame`);
      } finally {
        await browser.close();
      }
      return;
    }

    const ev = JSON.parse(fs.readFileSync(path.join(PROJ_DIR, 'fight_events.json'), 'utf8'));
    const totalFrames = Math.ceil(ev.duration * fps);
    let f0 = 0, f1 = totalFrames;
    if (shardArg) {
      const [sIdx, sTot] = shardArg.split('=')[1].split('/').map(Number);
      const perShard = Math.ceil(totalFrames / sTot);
      f0 = Math.min(totalFrames, sIdx * perShard);
      f1 = Math.min(totalFrames, (sIdx + 1) * perShard);
      console.log(`[Shard ${sIdx}/${sTot}] frames ${f0}..${f1} / ${totalFrames} (${fps} fps, glscale=${glscale})`);
    }
    const outPath = outArg ? path.resolve(PROJ_DIR, outArg.split('=')[1]) : path.join(QC_DIR, 'render-full.mp4');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    await renderShard(puppeteer, chromePath, port, fps, f0, f1, outPath, query);
    console.log('[SAVED]', outPath);
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
