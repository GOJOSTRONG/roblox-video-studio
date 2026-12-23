// ============================================================================
// Fast Hardware-GPU (Windows ANGLE D3D11) & SwiftShader Fallback Renderer for
// 'Carry My Bags — Episode 1: The E-Rank System & The Real World'
// ============================================================================
// Usage:
//   node render.mjs --gate2 --glscale=1.0            (36-panel QA + ms/frame benchmark)
//   node render.mjs --full --fps=30 --glscale=0.67   (Full 5,205-frame local GPU MP4 + audio mux!)
//   node render.mjs --shard=0/10 --fps=30 --swiftshader --out=qc/shard-0.mp4
// ============================================================================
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
  '.ttf': 'font/ttf',
};

function startServer(port = 0) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      let filePath = null;
      if (urlPath === '/' || urlPath === '/index.html') filePath = path.join(__dirname, 'index.html');
      else if (urlPath.startsWith('/node_modules/')) filePath = path.join(LOCAL_NM, urlPath.slice('/node_modules/'.length));
      else if (urlPath.startsWith('/assets/') || urlPath.startsWith('/projects/')) {
        const rootCand = path.join(STUDIO_DIR, urlPath.slice(1));
        const projCand = path.join(PROJ_DIR, urlPath.slice(1));
        filePath = fs.existsSync(rootCand) ? rootCand : projCand;
      } else {
        filePath = path.resolve(__dirname, urlPath.replace(/^\/+/, ''));
      }
      if (urlPath === '/favicon.ico') { res.writeHead(204); res.end(); return; }
      if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        console.warn('[HTTP 404]', urlPath);
        res.writeHead(404); res.end('Not found: ' + urlPath); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(port, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  throw new Error('Chrome/Edge not found! Set CHROME_PATH.');
}

function buildChromeArgs(useSwiftShader) {
  const base = [
    '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
    '--enable-webgl', '--ignore-gpu-blocklist', '--window-size=1080,1920',
  ];
  if (useSwiftShader || process.env.CI || process.platform === 'linux') {
    return [...base, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  }
  if (process.platform === 'win32') {
    // Hardware ANGLE D3D11 WebGL on local Intel UHD / NVIDIA / AMD GPU!
    return [...base, '--use-gl=angle', '--use-angle=d3d11', '--enable-gpu-rasterization', '--disable-gpu-sandbox'];
  }
  return [...base, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
}

async function openScenePage(browser, port, query = '') {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('[pageerror]', e));
  page.on('console', (m) => { if (m.type() === 'error') console.error('[console.error]', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/index.html${query}`, { waitUntil: 'networkidle0', timeout: 120000 });
  await page.waitForFunction(() => window.SCENE_READY || window.SCENE_ERROR, { timeout: 120000 });
  const err = await page.evaluate(() => window.SCENE_ERROR);
  if (err) throw new Error('Scene init failed:\n' + err);
  const glInfo = await page.evaluate(() => window.GL_INFO || 'unknown');
  console.log(`[WebGL Renderer] ${glInfo}`);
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
    const b64 = await page.evaluate((t) => window.renderFrameJpg(t, 0.94), ts);
    const dt = Date.now() - t0;
    totalMs += dt;
    const f = path.join(QC_DIR, `_g2_${path.basename(outSheet)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    tmpFiles.push(f);
    if (sight.clear) clearCount++;
    const tag = sight.clear ? '[CLEAR]' : `[ISSUE: ${sight.hit}]`;
    console.log(`  [QA] ${i + 1}/9 @ ${ts.toFixed(3)}s (${dt}ms) ${tag} (${lbl})`);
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

async function renderRange(puppeteer, chromePath, chromeArgs, port, fps, f0, f1, outVideoOnly, query) {
  const browser = await puppeteer.launch({
    executablePath: chromePath, headless: 'new', protocolTimeout: 600000,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: chromeArgs,
  });
  const count = f1 - f0;
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
    '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    outVideoOnly,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const t0 = Date.now();
  try {
    const page = await openScenePage(browser, port, query);
    for (let f = f0; f < f1; f++) {
      const b64 = await page.evaluate((ts) => window.renderFrameJpg(ts, 0.93), f / fps);
      const jpg = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
      const done = f - f0 + 1;
      if (done % 60 === 0 || done === count) {
        const elapsed = (Date.now() - t0) / 1000;
        const rate = done / Math.max(0.01, elapsed);
        const eta = Math.round((count - done) / Math.max(0.01, rate));
        console.log(`  [Render] ${done}/${count} frames (${rate.toFixed(2)} fps | elapsed ${Math.round(elapsed)}s | ETA ${eta}s)`);
      }
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));
  } finally {
    await browser.close();
  }
}

async function muxWithAudio(videoOnlyPath, audioPath, finalOutPath) {
  fs.mkdirSync(path.dirname(finalOutPath), { recursive: true });
  await new Promise((res, rej) => {
    const p = spawn('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-i', videoOnlyPath, '-i', audioPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
      '-movflags', '+faststart', '-shortest',
      finalOutPath,
    ], { stdio: 'inherit' });
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg mux failed ' + c))));
  });
}

async function main() {
  const args = process.argv.slice(2);
  const isGate2 = args.includes('--gate2');
  const isFull = args.includes('--full');
  const useSwiftShader = args.includes('--swiftshader');
  const fpsArg = args.find((a) => a.startsWith('--fps='));
  const fps = fpsArg ? Number(fpsArg.split('=')[1]) : 30;
  const glArg = args.find((a) => a.startsWith('--glscale='));
  const glscale = glArg ? Number(glArg.split('=')[1]) : (isGate2 ? 1.0 : 0.75);
  const shardArg = args.find((a) => a.startsWith('--shard='));
  const outArg = args.find((a) => a.startsWith('--out='));
  const query = `?glscale=${glscale}`;

  const puppeteerMod = await import(pathToFileURL(path.join(LOCAL_NM, 'puppeteer-core', 'lib', 'esm', 'puppeteer', 'puppeteer-core.js')).href);
  const puppeteer = puppeteerMod.default || puppeteerMod;
  const chromePath = findChrome();
  const chromeArgs = buildChromeArgs(useSwiftShader);
  const { server, port } = await startServer();

  try {
    const wordsPath = path.join(PROJ_DIR, 'assets', 'audio', 'vo-words.json');
    const wd = JSON.parse(fs.readFileSync(wordsPath, 'utf8'));
    const totalFrames = Math.ceil(wd.duration * fps);

    if (isGate2) {
      const browser = await puppeteer.launch({
        executablePath: chromePath, headless: 'new', protocolTimeout: 300000,
        defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: chromeArgs,
      });
      try {
        const page = await openScenePage(browser, port, query);
        const picks = await page.evaluate(() => window.getGate2Picks());
        const sheets = [
          ['sheet1', 'gate2-r15-ep1-1.png'],
          ['sheet2', 'gate2-r15-ep1-2.png'],
          ['sheet3', 'gate2-r15-ep1-3.png'],
          ['sheet4', 'gate2-r15-ep1-4.png'],
        ];
        let totalClear = 0, totalPanels = 0, avgSum = 0;
        for (const [key, fname] of sheets) {
          if (!picks[key]) continue;
          const r = await renderGrid3x3(page, picks[key], path.join(QC_DIR, fname));
          totalClear += r.clearCount;
          totalPanels += picks[key].length;
          avgSum += r.avgMs;
        }
        const detT = 157.40;
        const dA = await page.evaluate((t) => window.renderFrameJpg(t, 0.90), detT);
        await page.evaluate(() => window.renderFrameJpg(0.0, 0.90));
        const dB = await page.evaluate((t) => window.renderFrameJpg(t, 0.90), detT);
        console.log(`  [DETERMINISM @ ${detT}s] ${dA === dB ? 'EXACT BIT-IDENTICAL PASS' : 'MISMATCH'}`);

        const avgMs = Math.round(avgSum / sheets.length);
        const estMin = ((avgMs * totalFrames) / 60000).toFixed(1);
        console.log(`\n=== GATE 2 SUMMARY (glscale=${glscale}): ${totalClear}/${totalPanels} CLEAR | avg ${avgMs}ms/frame | est full ${totalFrames}f local render ~${estMin} min ===`);
      } finally {
        await browser.close();
      }
    } else if (isFull) {
      const videoTmp = path.join(QC_DIR, '_ep1_r15_video_only.mp4');
      const audioPath = path.join(PROJ_DIR, 'assets', 'audio', 'master-mix.wav');
      const finalOut = outArg
        ? path.resolve(STUDIO_DIR, outArg.split('=')[1])
        : path.join(STUDIO_DIR, 'export', 'shorts-9x16', 'carry-my-bags-ep1-real-world.mp4');
      console.log(`[FULL LOCAL GPU RENDER] ${totalFrames} frames @ ${fps}fps (glscale=${glscale}, mode=${useSwiftShader ? 'SwiftShader' : 'Hardware GPU'}) -> ${finalOut}`);
      await renderRange(puppeteer, chromePath, chromeArgs, port, fps, 0, totalFrames, videoTmp, query);
      console.log(`[MUX] Muxing video with verified 3-bus master audio (${audioPath})...`);
      await muxWithAudio(videoTmp, audioPath, finalOut);
      if (fs.existsSync(videoTmp)) fs.unlinkSync(videoTmp);
      // Mirror to export/ep1-carry-my-bags/ as well
      const mirrorOut = path.join(STUDIO_DIR, 'export', 'ep1-carry-my-bags', 'carry-my-bags-ep1-real-world.mp4');
      fs.mkdirSync(path.dirname(mirrorOut), { recursive: true });
      fs.copyFileSync(finalOut, mirrorOut);
      console.log(`[COMPLETE] Final MP4 written to:\n  - ${finalOut}\n  - ${mirrorOut}`);
    } else if (shardArg) {
      const [sIdx, sTot] = shardArg.split('=')[1].split('/').map(Number);
      const perShard = Math.ceil(totalFrames / sTot);
      const f0 = sIdx * perShard;
      const f1 = Math.min(totalFrames, f0 + perShard);
      const outPath = path.resolve(PROJ_DIR, outArg ? outArg.split('=')[1] : `qc/shard-${sIdx}.mp4`);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      console.log(`[Shard ${sIdx}/${sTot}] Rendering frames ${f0}..${f1 - 1} (${f1 - f0} frames @ ${fps}fps, glscale=${glscale}) -> ${outPath}`);
      await renderRange(puppeteer, chromePath, chromeArgs, port, fps, f0, f1, outPath, query);
    }
  } finally {
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
