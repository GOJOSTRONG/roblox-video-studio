// Cross-Platform Parallel Three.js Renderer for 'The Weakest Summoner In Purrfect Harvest'
// Supports --gate2 (renders BOTH 9-shot Story Sheet + 9-frame Physics Motion & Chloe 3D Hair QA Sheet!),
// --shard=k/N (for 6-VM GitHub Actions matrix), --video, and --serve!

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
const FALLBACK_NM = path.join(STUDIO_DIR, 'projects', 'ep3-five-town-mega-gala', 'webgl', 'node_modules');
const SHARED_NM = fs.existsSync(path.join(LOCAL_NM, 'three')) ? LOCAL_NM : FALLBACK_NM;
const SUITE_TEX = path.join(STUDIO_DIR, '.agents', 'skills', 'roblox-shorts-skill-suite', 'template', 'textures');
const OUT_MP4 = path.join(STUDIO_DIR, 'export', 'shorts-9x16', 'the-weakest-prince.mp4');
const QC_DIR = path.join(PROJ_DIR, 'qc');
fs.mkdirSync(QC_DIR, { recursive: true });
fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.wav': 'audio/wav',
};

function startServer(port = 0) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      let filePath = null;
      if (urlPath === '/' || urlPath === '/index.html') filePath = path.join(__dirname, 'index.html');
      else if (urlPath.startsWith('/node_modules/')) filePath = path.join(SHARED_NM, urlPath.slice('/node_modules/'.length));
      else if (urlPath.startsWith('/suite-tex/')) filePath = path.join(SUITE_TEX, urlPath.slice('/suite-tex/'.length));
      else if (urlPath.startsWith('/assets/') || urlPath.startsWith('/projects/')) filePath = path.join(STUDIO_DIR, urlPath.slice(1));
      else filePath = path.join(__dirname, urlPath.slice(1));
      if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404); res.end('Not found: ' + urlPath); return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(port, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function findChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  for (const c of [
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
  ]) if (c && fs.existsSync(c)) return c;
  throw new Error('Chrome not found');
}

function findFFmpeg() {
  try { execSync('ffmpeg -version', { stdio: 'ignore' }); return 'ffmpeg'; } catch {}
  throw new Error('ffmpeg not found');
}

function buildChromeArgs() {
  const glFlags = os.platform() === 'win32'
    ? ['--use-gl=angle', '--use-angle=d3d11']
    : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  return [
    '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
    ...glFlags, '--enable-webgl', '--ignore-gpu-blocklist', '--window-size=1080,1920',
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

async function renderGrid3x3(page, ffmpegBin, picks, outSheet) {
  const tmpFiles = [];
  for (let i = 0; i < picks.length; i++) {
    const [lbl, ts, overrideCam] = picks[i];
    const b64 = await page.evaluate((t, cam) => window.renderFrameJpg(t, 0.92, cam), ts, overrideCam || null);
    const f = path.join(QC_DIR, `_g2_${path.basename(outSheet)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    tmpFiles.push(f);
    console.log(`  [QA] ${i + 1}/9 @ ${ts.toFixed(2)}s (${lbl})`);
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
    '-map', '[out]', '-frames:v', '1', outSheet
  );
  await new Promise((res, rej) => {
    const p = spawn(ffmpegBin, ffArgs, { stdio: 'inherit' });
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg sheet failed ' + c))));
  });
  for (const f of tmpFiles) fs.unlinkSync(f);
  console.log(`[DONE] QA Sheet -> ${outSheet}`);
}

async function renderChunk(puppeteer, chromePath, port, ffmpegBin, fps, startFrame, endFrame, outPath, workerIdx, query = '') {
  const browser = await puppeteer.launch({
    executablePath: chromePath, headless: 'new', protocolTimeout: 600000,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: buildChromeArgs(),
  });
  const count = endFrame - startFrame;
  const ff = spawn(ffmpegBin, [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
    '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    outPath,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const t0 = Date.now();
  try {
    const page = await openScenePage(browser, port, query);
    for (let f = startFrame; f < endFrame; f++) {
      const b64 = await page.evaluate((ts) => window.renderFrameJpg(ts, 0.90), f / fps);
      const jpg = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
      const done = f - startFrame + 1;
      if (done % 45 === 0 || f === endFrame - 1) {
        const el = (Date.now() - t0) / 1000;
        const rate = done / Math.max(0.1, el);
        console.log(`  [W${workerIdx}] ${done}/${count} (${(done * 100 / count).toFixed(1)}%) | ${rate.toFixed(2)} fps`);
      }
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('exit', (c) => (c === 0 ? res() : rej(new Error(`W${workerIdx} ffmpeg exit ${c}`)))));
  } finally {
    await browser.close();
  }
}

async function main() {
  if (process.argv.includes('--serve')) {
    const { port } = await startServer(8765);
    console.log(`[Preview] Open http://127.0.0.1:${port}/ in Chrome`);
    return;
  }
  const shardArg = process.argv.find((a) => a.startsWith('--shard='));
  const mode = shardArg ? 'shard' : (process.argv.includes('--video') ? 'video' : 'gate2');
  const fpsArg = process.argv.find((a) => a.startsWith('--fps='));
  const glArg = process.argv.find((a) => a.startsWith('--glscale='));
  const outArg = process.argv.find((a) => a.startsWith('--out='));
  const fastShadow = process.argv.includes('--fastshadow');
  const FPS = fpsArg ? Number(fpsArg.split('=')[1]) : 30;
  const qParts = [];
  if (glArg) qParts.push(`glscale=${glArg.split('=')[1]}`);
  if (fastShadow) qParts.push('fastshadow=1');
  const sceneQuery = qParts.length ? `?${qParts.join('&')}` : '';

  const { default: puppeteer } = await import(
    pathToFileURL(path.join(SHARED_NM, 'puppeteer-core', 'lib', 'esm', 'puppeteer', 'puppeteer-core.js')).href
  );
  const { server, port } = await startServer(0);
  const chromePath = findChrome();
  const ffmpegBin = findFFmpeg();

  if (mode === 'shard') {
    const [sIdx, sTot] = shardArg.split('=')[1].split('/').map(Number);
    const voPath = path.join(PROJ_DIR, 'assets', 'audio', 'vo-words.json');
    const dur = Number(JSON.parse(fs.readFileSync(voPath, 'utf8')).duration);
    const totalFrames = Math.ceil(dur * FPS);
    const chunkLen = Math.ceil(totalFrames / sTot);
    const f0 = sIdx * chunkLen;
    const f1 = Math.min(totalFrames, f0 + chunkLen);
    const outPath = outArg ? path.resolve(PROJ_DIR, outArg.split('=')[1]) : path.join(QC_DIR, `shard-${sIdx}.mp4`);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    console.log(`[Shard ${sIdx}/${sTot}] Frames ${f0}..${f1} (${f1 - f0}/${totalFrames})`);
    try {
      await renderChunk(puppeteer, chromePath, port, ffmpegBin, FPS, f0, f1, outPath, sIdx + 1, sceneQuery);
    } finally {
      server.close();
    }
    return;
  }

  const browser = await puppeteer.launch({
    executablePath: chromePath, headless: 'new', protocolTimeout: 600000,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 }, args: buildChromeArgs(),
  });
  try {
    const page = await openScenePage(browser, port, sceneQuery);
    const { dur, segs } = await page.evaluate(() => ({ dur: window.SCENE_DUR, segs: window.SCENE_SEGS }));
    const byId = Object.fromEntries(segs.map((s) => [s.id, s]));
    const at = (id, frac) => byId[id].start + (byId[id].end - byId[id].start) * frac;
    console.log(`[Scene] Ready! Duration=${dur.toFixed(2)}s, ${segs.length} segments`);

    // Sheet 1: 9-Shot Story Overview QA
    await renderGrid3x3(page, ffmpegBin, [
      ['1. 100-Ton Bell Grip', at('p01', 0.42)],
      ['2. Briggs Crown Grab + Chloe 3D Hair', at('p02', 0.80)],
      ['3. Exile Gallop w/ Shadow Cat', at('p03', 0.50)],
      ['4. Baker Tom Bell Toss Bounce', at('p04', 0.56)],
      ['5. Shadow Cat 14-Chunk Boulder Shatter', at('p05', 0.78)],
      ['6. 0.50s Silence Drop Close-Up', at('drop', 0.55)],
      ['7. 3-Cat Squad Attack + Pillar Dive', at('p07', 0.66)],
      ['8. Cats Swarm Briggs + Crown Swat', at('p08', 0.72)],
      ['9. Zero Hits Victory w/ 3 Cats', at('end_hold', 0.50)],
    ], path.join(QC_DIR, 'gate2-prince-sheet.png'));

    // Sheet 2: Physics Motion & Chloe 3D Hair Verification Sheet!
    await renderGrid3x3(page, ffmpegBin, [
      // Row 1: Chloe's BRAND-NEW Sculpted 3D Hair Closeups (Front + 3/4) + Briggs Physical Hand-Socket Crown Grab!
      ['1. Chloe Sculpted 3D Hair (Front)', at('p02', 0.75), { pos: [0.85, 2.75, 0.35], look: [1.55, 2.55, -2.15], fov: 36 }],
      ['2. Chloe Sculpted 3D Hair (Side 3/4)', at('p02', 0.75), { pos: [3.45, 2.80, -0.35], look: [1.55, 2.55, -2.15], fov: 36 }],
      ['3. Briggs Hand-Socket Crown Lift', at('p02', 0.48)],
      // Row 2: Real Pendulum Log Duck Clearance + Shadow Cat Mid-Leap + Boulder Shatter Bouncing Chunks!
      ['4. Real Pendulum Log Duck Gap', at('p05', 0.23)],
      ['5. Shadow Cat Parabolic Leap', at('p05', 0.66)],
      ['6. 14 Stone Chunks Flying & Bouncing', at('p05', 0.84)],
      // Row 3: Guardian Mace Ground-Slam Crater + Pillar Vault Dive + Crown Caught In Gary Hand!
      ['7. Mace Slam Crater + Gary Dodge', at('p07', 0.24)],
      ['8. Shadow Cat Pillar Vault Dive', at('p07', 0.58)],
      ['9. Crown Caught In Gary Hand', at('p08', 0.92)],
    ], path.join(QC_DIR, 'gate2-physics-motion.png'));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
