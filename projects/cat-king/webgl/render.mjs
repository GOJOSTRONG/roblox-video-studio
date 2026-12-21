// Parallel 10-VM Shard & Dual 18-Panel Timeline Gate 2 Renderer for 'In This Town: CAT KING'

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
    const [lbl, ts] = picks[i];
    const sight = await page.evaluate((t) => window.auditCameraSightline(t), ts);
    const b64 = await page.evaluate((t) => window.renderFrameJpg(t, 0.92, false), ts);
    const f = path.join(QC_DIR, `_g2_${path.basename(outSheet)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    tmpFiles.push(f);
    if (sight.clear) clearCount++;
    const tag = sight.clear ? '[CLEAR]' : `[OCCLUDED by ${sight.hit} @ ${sight.dist}/${sight.targetDist}]`;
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
      const b64 = await page.evaluate((ts) => window.renderFrameJpg(ts, 0.89, false), f / fps);
      const jpg = Buffer.from(b64, 'base64');
      if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
      const done = f - f0 + 1;
      if (done % 50 === 0 || f === f1 - 1) {
        const el = (Date.now() - t0) / 1000;
        console.log(`  [W${wIdx}] ${done}/${count} (${(done * 100 / count).toFixed(1)}%) | ${(done / Math.max(0.1, el)).toFixed(2)} fps`);
      }
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('exit', (c) => (c === 0 ? res() : rej(new Error(`W${wIdx} ffmpeg exit ${c}`)))));
  } finally {
    await browser.close();
  }
}

async function main() {
  const shardArg = process.argv.find((a) => a.startsWith('--shard='));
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
    pathToFileURL(path.join(LOCAL_NM, 'puppeteer-core', 'lib', 'esm', 'puppeteer', 'puppeteer-core.js')).href
  );
  const { server, port } = await startServer(0);
  const chromePath = findChrome();

  if (shardArg) {
    const [sIdx, sTot] = shardArg.split('=')[1].split('/').map(Number);
    const dur = Number(JSON.parse(fs.readFileSync(path.join(PROJ_DIR, 'assets', 'audio', 'vo-words.json'), 'utf8')).duration);
    const totalFrames = Math.ceil(dur * FPS);
    const chunkLen = Math.ceil(totalFrames / sTot);
    const f0 = sIdx * chunkLen;
    const f1 = Math.min(totalFrames, f0 + chunkLen);
    const outPath = outArg ? path.resolve(PROJ_DIR, outArg.split('=')[1]) : path.join(QC_DIR, `shard-${sIdx}.mp4`);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    console.log(`[Shard ${sIdx}/${sTot}] Frames ${f0}..${f1} (${f1 - f0}/${totalFrames}) dur=${dur.toFixed(2)}s`);
    try {
      await renderChunk(puppeteer, chromePath, port, FPS, f0, f1, outPath, sIdx + 1, sceneQuery);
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
    console.log(`[CAT KING Timeline] Duration=${dur.toFixed(2)}s (${(dur / 60).toFixed(2)}m) | ${segs.length} beats | subStart=${subStart.toFixed(2)}s`);

    await renderGrid3x3(page, [
      ['1. Crownfall Hallway Hook', at('s01', 0.55)],
      ['2. Briggs S-Rank Flame-Tiger', at('s02', 0.65)],
      ['3. Scanner 9999+ Overflow Clue', at('s03', 0.65)],
      ['4. Hallway Mockery (0.0 Badge)', at('s04', 0.35)],
      ['5. Watchman Tom & Founder Plaque', at('s04', 0.82)],
      ['6. Midnight Belltower Rain', at('s05', 0.55)],
      ['7. Soot Kitten Hatches on Crate', at('s06', 0.65)],
      ['8. Colosseum Trial & Flame-Tiger', at('s07', 0.60)],
      ['9. Tiger Mid-Air Lunge + Drop #1', at('drop_twist1', 0.50)],
    ], path.join(QC_DIR, 'gate2-cat-king-timeline-1.png'));

    await renderGrid3x3(page, [
      ['10. TWIST #1 Kitten Golden Eye', at('s09', 0.22)],
      ['11. Flame-Tiger Bowed Flat!', at('s09', 0.72)],
      ['12. Briggs Terror Shock', at('s10', 0.55)],
      ['13. Evelyn Sovereign Crimson Aura', at('s11', 0.62)],
      ['14. Commander Tom + Subscribe Pop', subStart + 2.05],
      ['15. TWIST #2 Relic Vault Swap', at('s13', 0.68)],
      ['16. Tom 9999+ Overflow Callback', at('s14', 0.65)],
      ['17. Kitten Golden Starlight Merge', at('s15', 0.78)],
      ['18. TWIST #3 CAT KING Finale!', at('s16', 0.80)],
    ], path.join(QC_DIR, 'gate2-cat-king-timeline-2.png'));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
