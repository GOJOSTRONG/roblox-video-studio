// Parallel 10-VM Shard & Triple 27-Panel Gate 2 Renderer for 'Carry My Bags (Part 1)'
// Includes automated Raycaster sightline audit AND per-frame SwiftShader ms/frame benchmark!

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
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
  '.glb': 'model/gltf-binary', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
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
  await page.goto(`http://127.0.0.1:${port}/index.html${query}`, { waitUntil: 'networkidle0', timeout: 120000 });
  await page.waitForFunction(() => window.SCENE_READY || window.SCENE_ERROR, { timeout: 120000 });
  const err = await page.evaluate(() => window.SCENE_ERROR);
  if (err) throw new Error('Scene init failed:\n' + err);
  return page;
}

async function renderGrid3x3(page, picks, outSheet) {
  const tmpFiles = [];
  let clearCount = 0;
  let totalMs = 0;
  for (let i = 0; i < picks.length; i++) {
    const [lbl, ts] = picks[i];
    const t0 = Date.now();
    const sight = await page.evaluate((t) => window.auditCameraSightline(t), ts);
    const b64 = await page.evaluate((t) => window.renderFrameJpg(t, 0.92), ts);
    const dt = Date.now() - t0;
    totalMs += dt;
    const f = path.join(QC_DIR, `_g2_${path.basename(outSheet)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    tmpFiles.push(f);
    if (sight.clear) clearCount++;
    const tag = sight.clear ? '[CLEAR]' : `[OCCLUDED by ${sight.hit} @ ${sight.dist}/${sight.targetDist}]`;
    console.log(`  [QA] ${i + 1}/9 @ ${ts.toFixed(2)}s (${dt}ms) ${tag} (${lbl})`);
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
  const avgMs = Math.round(totalMs / picks.length);
  console.log(`[DONE] ${outSheet} (${clearCount}/9 CLEAR | avg ${avgMs}ms/frame)`);
  return { clearCount, avgMs };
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
    '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    outPath,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const t0 = Date.now();
  try {
    const page = await openScenePage(browser, port, query);
    for (let f = f0; f < f1; f++) {
      const b64 = await page.evaluate((ts) => window.renderFrameJpg(ts, 0.89), f / fps);
      const jpg = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
      const done = f - f0 + 1;
      if (done % 45 === 0 || done === count) {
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
  const fps = fpsArg ? Number(fpsArg.split('=')[1]) : 30;
  const glArg = args.find((a) => a.startsWith('--glscale='));
  const glscale = glArg ? Number(glArg.split('=')[1]) : 0.67;
  const shardArg = args.find((a) => a.startsWith('--shard='));
  const outArg = args.find((a) => a.startsWith('--out='));
  const query = `?glscale=${glscale}`;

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
        const picks = await page.evaluate(() => window.getGate2Picks());
        const r1 = await renderGrid3x3(page, picks.sheet1, path.join(QC_DIR, 'gate2-carry-my-bags-1.png'));
        const r2 = await renderGrid3x3(page, picks.sheet2, path.join(QC_DIR, 'gate2-carry-my-bags-2.png'));
        const r3 = await renderGrid3x3(page, picks.sheet3, path.join(QC_DIR, 'gate2-carry-my-bags-3.png'));
        const totalClear = r1.clearCount + r2.clearCount + r3.clearCount;
        const avgMs = Math.round((r1.avgMs + r2.avgMs + r3.avgMs) / 3);
        const estShardMin = ((avgMs * 535) / 60000).toFixed(1);
        console.log(`\n=== GATE 2 SUMMARY: ${totalClear}/27 CLEAR | avg ${avgMs}ms/frame | est 10-VM shard ~${estShardMin} min ===`);
      } finally {
        await browser.close();
      }
    } else if (shardArg) {
      const [sIdx, sTot] = shardArg.split('=')[1].split('/').map(Number);
      const wordsPath = path.join(PROJ_DIR, 'assets', 'audio', 'vo-words.json');
      const wd = JSON.parse(fs.readFileSync(wordsPath, 'utf8'));
      const totalFrames = Math.ceil(wd.duration * fps);
      const perShard = Math.ceil(totalFrames / sTot);
      const f0 = sIdx * perShard;
      const f1 = Math.min(totalFrames, f0 + perShard);
      const outPath = path.resolve(PROJ_DIR, outArg ? outArg.split('=')[1] : `qc/shard-${sIdx}.mp4`);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      console.log(`[Shard ${sIdx}/${sTot}] Rendering frames ${f0}..${f1 - 1} (${f1 - f0} frames @ ${fps}fps, total ${totalFrames}) -> ${outPath}`);
      await renderShard(puppeteer, chromePath, port, fps, f0, f1, outPath, query);
    }
  } finally {
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
