// Parallel 20-VM Shard (60 FPS Ready!) & Triple 27-Panel Gate 2 QA Renderer for 'In This Town: Spin Blox Midnight'

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execSync } from 'node:child_process';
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
  '.glb': 'model/gltf-binary', '.wav': 'audio/wav',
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
  for (let i = 0; i < picks.length; i++) {
    const [lbl, ts, mode] = picks[i];
    const sight = mode
      ? await page.evaluate((m) => window.renderDetailShot(m), mode)
      : await page.evaluate((t) => window.auditCameraSightline(t), ts);
    const b64 = mode
      ? await page.evaluate((m) => window.renderDetailJpg(m, 0.92), mode)
      : await page.evaluate((t) => window.renderFrameJpg(t, 0.92), ts);
    const f = path.join(QC_DIR, `_g2_${path.basename(outSheet)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    tmpFiles.push(f);
    if (sight.clear) clearCount++;
    const tag = sight.clear ? '[CLEAR]' : `[ISSUE: ${sight.reason || sight.hit}]`;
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
}

async function renderChunk(puppeteer, chromePath, port, fps, f0, f1, outPath, wIdx, query) {
  const browser = await puppeteer.launch({
    executablePath: chromePath, headless: 'new', protocolTimeout: 600000,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: buildChromeArgs(),
  });
  const count = f1 - f0;
  // True Master-Grade Lossless PNG Pipe -> Dark-Scene aq-mode=3 CRF 8 High-Bitrate H.264 (~250-310 MB true quality!)
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-vcodec', 'png', '-r', String(fps), '-i', '-',
    '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '8',
    '-maxrate', '34M', '-bufsize', '48M',
    '-profile:v', 'high', '-level', '4.2', '-g', String(fps), '-bf', '2',
    '-x264-params', 'aq-mode=3:aq-strength=1.22:deblock=-1,-1',
    '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    outPath,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const t0 = Date.now();
  try {
    const page = await openScenePage(browser, port, query);
    for (let f = f0; f < f1; f++) {
      const b64 = await page.evaluate((ts) => window.renderFramePng(ts), f / fps);
      const png = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
      const done = f - f0 + 1;
      if (done % 45 === 0 || done === count) {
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
  const fastShadow = args.includes('--fastshadow');
  const fpsArg = args.find((a) => a.startsWith('--fps='));
  const fps = fpsArg ? Number(fpsArg.split('=')[1]) : 60;
  const glArg = args.find((a) => a.startsWith('--glscale='));
  const glscale = glArg ? glArg.split('=')[1] : '0.67';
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
        executablePath: chromePath, headless: 'new', protocolTimeout: 300000,
        defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: buildChromeArgs(),
      });
      try {
        const page = await openScenePage(browser, port, query);
        const picks = await page.evaluate(() => window.getGate2Picks());
        console.log('[Gate 2] Rendering 3x 9-panel Choices Rollercoaster QA contact sheets (27 shots)...');
        await renderGrid3x3(page, picks.montage, path.join(QC_DIR, 'gate2-spinblox-harder-montage.png'));
        await renderGrid3x3(page, picks.tournament, path.join(QC_DIR, 'gate2-spinblox-harder-tournament.png'));
        await renderGrid3x3(page, picks.details, path.join(QC_DIR, 'gate2-spinblox-harder-details.png'));
        console.log('[Gate 2] Running 120-timestamp continuous Zero-Blocking Sightline Sweep...');
        const sweep = await page.evaluate(() => window.auditCameraSweep(120));
        console.log(`[SWEEP] ${sweep.clear}/${sweep.total} [CLEAR] | issues=${sweep.issues.length}`);
        if (sweep.issues.length > 0) {
          for (const iss of sweep.issues.slice(0, 10)) console.error('  [BLOCKED]', iss);
          throw new Error(`Camera occlusion sweep failed: ${sweep.issues.length} blocked frames!`);
        }
      } finally {
        await browser.close();
      }
      return;
    }

    const wordsPath = path.join(PROJ_DIR, 'assets', 'audio', 'vo-words.json');
    const dur = JSON.parse(fs.readFileSync(wordsPath, 'utf8')).duration;
    const totalFrames = Math.ceil(dur * fps);

    let fStart = 0, fEnd = totalFrames;
    if (shardArg) {
      const [idxStr, totStr] = shardArg.split('=')[1].split('/');
      const idx = Number(idxStr), tot = Number(totStr);
      fStart = Math.floor((idx * totalFrames) / tot);
      fEnd = Math.floor(((idx + 1) * totalFrames) / tot);
    }

    const outRel = outArg ? outArg.split('=')[1] : 'qc/video.mp4';
    const outPath = path.isAbsolute(outRel) ? outRel : path.join(PROJ_DIR, outRel);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });

    const workers = Math.min(2, Math.max(1, Math.floor(os.cpus().length / 2)));
    const count = fEnd - fStart;
    if (workers <= 1 || count < 40) {
      await renderChunk(puppeteer, chromePath, port, fps, fStart, fEnd, outPath, 0, query);
    } else {
      const subFiles = [];
      const tasks = [];
      for (let w = 0; w < workers; w++) {
        const sf0 = fStart + Math.floor((w * count) / workers);
        const sf1 = fStart + Math.floor(((w + 1) * count) / workers);
        const sfPath = `${outPath}.w${w}.mp4`;
        subFiles.push(sfPath);
        tasks.push(renderChunk(puppeteer, chromePath, port, fps, sf0, sf1, sfPath, w, query));
      }
      await Promise.all(tasks);
      const listFile = `${outPath}.concat.txt`;
      fs.writeFileSync(listFile, subFiles.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'));
      execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i "${listFile}" -c copy "${outPath}"`, { stdio: 'inherit' });
      fs.unlinkSync(listFile);
      for (const p of subFiles) fs.unlinkSync(p);
    }
    console.log(`[DONE] Rendered frames ${fStart}..${fEnd} -> ${outPath}`);
  } finally {
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
