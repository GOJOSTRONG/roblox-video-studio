// Cross-Platform Parallel Three.js Renderer for 'In This Town: The Blind Cat Summoner Prince (Part 2)'
// Supports --gate2 (renders TWO 9-panel QA sheets: 18 frames verifying Part 1 Recap, Stepmother & Briggs NEW 3D Hair,
// Rugged Valley Tom, 1-by-1 Cats, Tactile Sign Language, Official 1:1 Elemental Cats, Subscribe Pop-Up & Part 3 Cliffhanger!),
// --shard=k/N (for 10-VM GitHub Actions matrix), and --serve!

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
const QC_DIR = path.join(PROJ_DIR, 'qc');
fs.mkdirSync(QC_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.ttf': 'font/ttf', '.wav': 'audio/wav',
};

function startServer(port = 0) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      let filePath = null;
      if (urlPath === '/' || urlPath === '/index.html') filePath = path.join(__dirname, 'index.html');
      else if (urlPath.startsWith('/node_modules/')) filePath = path.join(SHARED_NM, urlPath.slice('/node_modules/'.length));
      else if (urlPath.startsWith('/suite-tex/')) filePath = path.join(SUITE_TEX, urlPath.slice('/suite-tex/'.length));
      else if (urlPath.startsWith('/assets/') || urlPath.startsWith('/projects/') || urlPath.startsWith('/PurrfectHarvest_Promo/')) {
        filePath = path.join(STUDIO_DIR, urlPath.slice(1));
      } else filePath = path.join(__dirname, urlPath.slice(1));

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
    const [lbl, ts, overrideCam, forceClean] = picks[i];
    const b64 = await page.evaluate((t, cam, clean) => window.renderFrameJpg(t, 0.92, cam, clean), ts, overrideCam || null, !!forceClean);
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
      if (done % 50 === 0 || f === endFrame - 1) {
        const el = (Date.now() - t0) / 1000;
        console.log(`  [W${workerIdx}] ${done}/${count} (${(done * 100 / count).toFixed(1)}%) | ${(done / Math.max(0.1, el)).toFixed(2)} fps`);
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
  const mode = shardArg ? 'shard' : 'gate2';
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
    const { dur, segs, subStart } = await page.evaluate(() => ({
      dur: window.SCENE_DUR, segs: window.SCENE_SEGS, subStart: window.SUB_START,
    }));
    const byId = Object.fromEntries(segs.map((s) => [s.id, s]));
    const at = (id, frac) => byId[id].start + (byId[id].end - byId[id].start) * frac;
    console.log(`[Scene] Ready! Duration=${dur.toFixed(2)}s, ${segs.length} segments, subStart=${subStart.toFixed(2)}s`);

    // Sheet 1: Full 9-Beat Part 2 Story Flow QA!
    await renderGrid3x3(page, ffmpegBin, [
      ['1. PART 1 RECAP Waterfall Plunge', at('s00', 0.52)],
      ['2. Thunder Falls Basin Rescue (Gary + Tabby + Tom)', at('s01', 0.65)],
      ['3. Tom Valley Shelter Wakeup (Gary + Barn Tabby)', at('s02', 0.30)],
      ['4. Tactile Sign Language Palm-to-Palm Glow', at('s03', 0.32)],
      ['5. Coronation Night Stepmother Crocodile Tears', at('s04', 0.48)],
      ['6. 1-by-1 Lightning Cat Shatters Pine Stump', at('s05', 0.68)],
      ['7. 1-by-1 Aurora Spirit Cat + Subscribe Clicked', subStart + 2.05],
      ['8. 1-by-1 Towering Frost Guardian Cat', at('s07', 0.72)],
      ['9. Coronation Entrance + TO BE CONTINUED Part 3', at('end_hold', 0.65)],
    ], path.join(QC_DIR, 'gate2-part2-sheet.png'));

    // Sheet 2: Close-Up Craft, Triple Matte-Satin 3D Hair Fixes & Strict 1-by-1 Solo Shots!
    await renderGrid3x3(page, ffmpegBin, [
      ['1. Stepmother NEW Matte-Satin 3D Hair + Crown Close-Up', at('s04', 0.48), { pos: [269.4, 3.42, -5.0], look: [269.4, 3.25, -7.9], fov: 34 }, true],
      ['2. Briggs NEW Matte-Satin 3D Hair + Smirk Close-Up', at('s04', 0.85), { pos: [271.15, 3.42, -4.9], look: [271.15, 3.22, -7.75], fov: 34 }, true],
      ['3. Rugged Valley Tom NEW Hair + Beard + Cloak Close-Up', at('s03', 0.35), { pos: [89.45, 2.22, 2.55], look: [90.75, 1.92, 0.60], fov: 34 }, true],
      ['4. 1-by-1 SOLO Ninja Cat on Cabin Beam', at('s02', 0.58)],
      ['5. 1-by-1 SOLO Knight Cat at Cabin Doorway', at('s02', 0.86)],
      ['6. Blind Gary Radiant Mute Smile (Understood)', at('s03', 0.86)],
      ['7. 0.55s Silence Drop: Crown Above Briggs', at('drop_coronation', 0.55)],
      ['8. Coronation Archway: Tom Signing + Gary Smirk', at('s08', 0.82)],
      ['9. Stepmother & Briggs Frozen in Total Shock!', at('s09', 0.82)],
    ], path.join(QC_DIR, 'gate2-part2-details.png'));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
