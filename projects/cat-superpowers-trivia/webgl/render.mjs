// Purrfect Squad Cat-Superpowers Trivia (>100s 9:16 v14) Renderer
// Supports:
//   --gate2           : 36-frame (4-sheet) high-res QA boards + 180-frame sightline sweep
//   --motion-preview  : Full-duration 6 FPS 540x960 audio-muxed MP4 (~660 frames, ~2-3 min!)
//   --shard=i/20      : 20-VM Native 1080x1920 TRUE 60 FPS PNG-pipe master shards!

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJ_DIR = path.resolve(__dirname, '..');
const STUDIO_DIR = path.resolve(PROJ_DIR, '..', '..');
const LOCAL_NM = path.join(__dirname, 'node_modules');
const QC_DIR = path.join(PROJ_DIR, 'qc');
fs.mkdirSync(QC_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary', '.wav': 'audio/wav', '.ttf': 'font/ttf',
};

function startServer(port = 0) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      let filePath = null;
      if (urlPath === '/' || urlPath === '/index.html') filePath = path.join(__dirname, 'index.html');
      else if (urlPath.startsWith('/node_modules/')) filePath = path.join(LOCAL_NM, urlPath.slice('/node_modules/'.length));
      else if (urlPath.startsWith('/assets/') || urlPath.startsWith('/projects/')) filePath = path.join(STUDIO_DIR, urlPath.slice(1));
      else filePath = path.join(__dirname, urlPath.slice(1));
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
  await page.goto(`http://127.0.0.1:${port}/index.html${query}`, { waitUntil: 'networkidle0', timeout: 180000 });
  await page.waitForFunction(() => window.SCENE_READY || window.SCENE_ERROR, { timeout: 180000 });
  const err = await page.evaluate(() => window.SCENE_ERROR);
  if (err) throw new Error('Scene init failed:\n' + err);
  return page;
}

async function renderGrid3x3(page, picks, outSheet) {
  const tmpFiles = [];
  let clearCount = 0;
  for (let i = 0; i < picks.length; i++) {
    const [lbl, ts] = picks[i];
    const sight = await page.evaluate((t) => window.auditCameraSightline(t), ts);
    const b64 = await page.evaluate((t) => window.renderFrameJpg(t, 0.92), ts);
    const f = path.join(QC_DIR, `_g2_${path.basename(outSheet)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    tmpFiles.push(f);
    if (sight.clear) clearCount++;
    const tag = sight.clear ? '[CLEAR]' : `[ISSUE: ${sight.reason || 'unknown'}]`;
    console.log(`  [QA] ${i + 1}/9 @ ${ts.toFixed(2)}s ${tag} (${lbl})`);
  }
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
  console.log(`[DONE] ${outSheet} (${clearCount}/9 CLEAR)`);
  return clearCount;
}

async function renderChunk(puppeteer, chromePath, port, fps, f0, f1, outPath, wIdx, query, previewMode = false) {
  const browser = await puppeteer.launch({
    executablePath: chromePath, headless: 'new', protocolTimeout: 600000,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: buildChromeArgs(),
  });
  const count = f1 - f0;
  const ffArgs = previewMode
    ? [
        '-y', '-loglevel', 'error',
        '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
        '-vf', 'scale=540:960,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22',
        '-pix_fmt', 'yuv420p', outPath,
      ]
    : [
        '-y', '-loglevel', 'error',
        '-f', 'image2pipe', '-vcodec', 'png', '-r', String(fps), '-i', '-',
        '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '8',
        '-maxrate', '36M', '-bufsize', '52M',
        '-profile:v', 'high', '-level', '4.2', '-g', String(fps), '-bf', '2',
        '-x264-params', 'aq-mode=3:aq-strength=1.22:deblock=-1,-1',
        '-pix_fmt', 'yuv420p', '-color_range', 'tv', outPath,
      ];

  const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  try {
    const page = await openScenePage(browser, port, query);
    for (let f = f0; f < f1; f++) {
      const b64 = previewMode
        ? await page.evaluate((ts) => window.renderFrameJpg(ts, 0.85), f / fps)
        : await page.evaluate((ts) => window.renderFramePng(ts), f / fps);
      const buf = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      const done = f - f0 + 1;
      if (done % 30 === 0 || done === count) {
        const el = (Date.now() - t0) / 1000;
        console.log(`  [W${wIdx}] ${done}/${count} (${(done / Math.max(0.1, el)).toFixed(2)} fps)`);
      }
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))));
  } finally {
    await browser.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const isGate2 = args.includes('--gate2');
  const isPreview = args.includes('--motion-preview');
  const fastShadow = args.includes('--fastshadow');
  const fpsArg = args.find((a) => a.startsWith('--fps='));
  // For >100s full motion preview, default to 6 FPS (or cap <= 8 FPS) so 1 VM finishes cleanly in ~2-3 min!
  let fps = fpsArg ? Number(fpsArg.split('=')[1]) : (isPreview ? 6 : 60);
  if (isPreview && fps > 8) fps = 6;
  const glArg = args.find((a) => a.startsWith('--glscale='));
  const glscale = glArg ? glArg.split('=')[1] : (isPreview ? '0.5' : '1.0');
  const shardArg = args.find((a) => a.startsWith('--shard='));
  const outArg = args.find((a) => a.startsWith('--out='));
  const query = `?glscale=${glscale}&fastshadow=${fastShadow ? '1' : '0'}`;

  const puppeteerMod = await import(pathToFileURL(path.join(LOCAL_NM, 'puppeteer-core', 'lib', 'esm', 'puppeteer', 'puppeteer-core.js')).href);
  const puppeteer = puppeteerMod.default || puppeteerMod;
  const chromePath = findChrome();
  const { server, port } = await startServer();

  try {
    if (isGate2) {
      const browser = await puppeteer.launch({
        executablePath: chromePath, headless: 'new', protocolTimeout: 600000,
        defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: buildChromeArgs(),
      });
      try {
        const page = await openScenePage(browser, port, query);
        const picks = await page.evaluate(() => window.getGate2Picks());
        let totalClear = 0;
        let totalPanels = 0;
        const sheets = [
          ['act1', path.join(QC_DIR, 'gate2-cats-act1.png')],
          ['act2', path.join(QC_DIR, 'gate2-cats-act2.png')],
          ['act3', path.join(QC_DIR, 'gate2-cats-act3.png')],
          ['act4', path.join(QC_DIR, 'gate2-cats-act4.png')],
        ];
        for (const [key, sheetPath] of sheets) {
          const list = picks[key];
          totalPanels += list.length;
          totalClear += await renderGrid3x3(page, list, sheetPath);
        }
        console.log(`\n=== GATE 2A PANELS: ${totalClear}/${totalPanels} [CLEAR] ===`);
        const sweep = await page.evaluate(() => window.auditCameraSweep(180));
        console.log(`=== 180-FRAME CONTINUOUS SWEEP: ${sweep.clear}/${sweep.total} [CLEAR] ===`);
        if (sweep.issues.length) {
          console.log('SWEEP ISSUES (first 20):');
          for (const it of sweep.issues.slice(0, 20)) console.log('  -', it);
        }
      } finally {
        await browser.close();
      }
      return;
    }

    const sync = JSON.parse(fs.readFileSync(path.join(PROJ_DIR, 'assets', 'sim', 'timeline-sync.json'), 'utf8'));
    const totalFrames = Math.ceil(sync.duration * fps);

    // Gate 2B: Full >100s 6 FPS 540x960 Motion Preview WITH muxed 4-voice audio!
    if (isPreview) {
      const mid = Math.floor(totalFrames / 2);
      const p0 = path.join(QC_DIR, '_mp_p0.mp4');
      const p1 = path.join(QC_DIR, '_mp_p1.mp4');
      const vidOnly = path.join(QC_DIR, '_mp_vid.mp4');
      const finalPreview = path.join(QC_DIR, 'motion-preview.mp4');
      const audioWav = path.join(PROJ_DIR, 'assets', 'audio', 'master-mix.wav');

      console.log(`[GATE 2B MOTION PREVIEW] Rendering ${totalFrames} frames (${sync.duration.toFixed(2)}s @ ${fps} fps, 540x960, 2 workers)...`);
      await Promise.all([
        renderChunk(puppeteer, chromePath, port, fps, 0, mid, p0, 0, query, true),
        renderChunk(puppeteer, chromePath, port, fps, mid, totalFrames, p1, 1, query, true),
      ]);
      const listPath = path.join(QC_DIR, '_mp_concat.txt');
      fs.writeFileSync(listPath, `file '${p0}'\nfile '${p1}'\n`);
      await new Promise((res, rej) => {
        const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', vidOnly], { stdio: 'inherit' });
        p.on('exit', (c) => (c === 0 ? res() : rej(new Error('mp concat failed ' + c))));
      });
      await new Promise((res, rej) => {
        const p = spawn('ffmpeg', [
          '-y', '-loglevel', 'error',
          '-i', vidOnly, '-i', audioWav,
          '-map', '0:v:0', '-map', '1:a:0',
          '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k',
          '-shortest', '-movflags', '+faststart', finalPreview,
        ], { stdio: 'inherit' });
        p.on('exit', (c) => (c === 0 ? res() : rej(new Error('mp audio mux failed ' + c))));
      });
      for (const tf of [p0, p1, vidOnly, listPath]) if (fs.existsSync(tf)) fs.unlinkSync(tf);
      console.log(`[GATE 2B COMPLETE] Audio-muxed motion preview -> ${finalPreview}`);
      return;
    }

    // 20-VM Native 1080x1920 TRUE 60 FPS Parallel Shard Render
    let shardIdx = 0, numShards = 1;
    if (shardArg) {
      const [a, b] = shardArg.split('=')[1].split('/').map(Number);
      shardIdx = a;
      numShards = b;
    }
    const perShard = Math.ceil(totalFrames / numShards);
    const fStart = Math.min(totalFrames, shardIdx * perShard);
    const fEnd = Math.min(totalFrames, (shardIdx + 1) * perShard);
    const outFile = outArg ? path.resolve(PROJ_DIR, outArg.split('=')[1]) : path.join(QC_DIR, `shard-${shardIdx}.mp4`);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });

    const workers = Math.min(2, Math.max(1, Math.floor(os.cpus().length / 2)));
    const count = fEnd - fStart;
    console.log(`[20-VM MASTER] Shard ${shardIdx}/${numShards}: frames ${fStart}..${fEnd - 1} (${count} frames @ ${fps} fps, glscale=${glscale})`);

    if (workers === 1 || count < 20) {
      await renderChunk(puppeteer, chromePath, port, fps, fStart, fEnd, outFile, 0, query, false);
    } else {
      const mid = fStart + Math.floor(count / 2);
      const part0 = outFile + '.p0.mp4';
      const part1 = outFile + '.p1.mp4';
      await Promise.all([
        renderChunk(puppeteer, chromePath, port, fps, fStart, mid, part0, 0, query, false),
        renderChunk(puppeteer, chromePath, port, fps, mid, fEnd, part1, 1, query, false),
      ]);
      const listPath = outFile + '.concat.txt';
      fs.writeFileSync(listPath, `file '${part0}'\nfile '${part1}'\n`);
      await new Promise((res, rej) => {
        const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', outFile], { stdio: 'inherit' });
        p.on('exit', (c) => (c === 0 ? res() : rej(new Error('shard concat failed ' + c))));
      });
      fs.unlinkSync(part0); fs.unlinkSync(part1); fs.unlinkSync(listPath);
    }
    console.log(`[SHARD COMPLETE] ${outFile}`);
  } finally {
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
