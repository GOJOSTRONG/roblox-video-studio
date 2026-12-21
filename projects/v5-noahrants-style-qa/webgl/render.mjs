// Renders 2 Showcase Contact Sheets for the v5 NoahRants Anime-Roblox Cast & Power VFX:
//   1. qc/gate2-v5-vfx-scenes.png     (4x2 grid of 9:16 vertical VFX shots matching dJiDdRuP96g!)
//   2. qc/gate2-v5-cast-turnaround.png (4x2 studio 3/4 Full + Side Temple/+26° Turn proof!)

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
  '.glb': 'model/gltf-binary',
};

function startServer() {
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
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

function findChrome() {
  for (const c of [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (c && fs.existsSync(c)) return c;
  }
  throw new Error('Chrome not found');
}

async function renderGrid4x2(page, shotIds, cellW, cellH, outPng) {
  const files = [];
  for (let i = 0; i < shotIds.length; i++) {
    const b64 = await page.evaluate((id) => window.renderShowcaseShot(id), shotIds[i]);
    const f = path.join(QC_DIR, `_tmp_${path.basename(outPng)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    files.push(f);
    console.log(`  [QA] ${i + 1}/${shotIds.length} ${shotIds[i]}`);
  }
  const ffArgs = ['-y', '-loglevel', 'error'];
  for (const f of files) ffArgs.push('-i', f);
  ffArgs.push(
    '-filter_complex',
    `[0:v]scale=${cellW}:${cellH}[v0];[1:v]scale=${cellW}:${cellH}[v1];[2:v]scale=${cellW}:${cellH}[v2];[3:v]scale=${cellW}:${cellH}[v3];` +
    `[4:v]scale=${cellW}:${cellH}[v4];[5:v]scale=${cellW}:${cellH}[v5];[6:v]scale=${cellW}:${cellH}[v6];[7:v]scale=${cellW}:${cellH}[v7];` +
    '[v0][v1][v2][v3]hstack=inputs=4[r0];[v4][v5][v6][v7]hstack=inputs=4[r1];[r0][r1]vstack=inputs=2[out]',
    '-map', '[out]', '-frames:v', '1', outPng,
  );
  await new Promise((res, rej) => {
    const p = spawn('ffmpeg', ffArgs, { stdio: 'inherit' });
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg failed ' + c))));
  });
  for (const f of files) fs.unlinkSync(f);
  console.log(`[DONE] Sheet -> ${outPng}`);
}

async function main() {
  const { server, port } = await startServer();
  const puppeteer = (await import(pathToFileURL(path.join(LOCAL_NM, 'puppeteer-core', 'lib', 'esm', 'puppeteer', 'puppeteer-core.js')).href)).default;
  const browser = await puppeteer.launch({
    executablePath: findChrome(), headless: 'new', protocolTimeout: 240000,
    defaultViewport: { width: 720, height: 1280, deviceScaleFactor: 1 },
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error('[pageerror]', e));
    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.waitForFunction(() => window.SCENE_READY || window.SCENE_ERROR, { timeout: 120000 });
    const err = await page.evaluate(() => window.SCENE_ERROR);
    if (err) throw new Error('Scene failed:\n' + err);

    await renderGrid4x2(
      page,
      [
        'vfx_hallway_crimson', 'vfx_portal_commander', 'vfx_hallway_crowd', 'vfx_briggs_violet',
        'vfx_gary_gold_king',  'vfx_stepmom_sovereign', 'vfx_closeup_tom',  'vfx_closeup_gary',
      ],
      450, 800,
      path.join(QC_DIR, 'gate2-v5-vfx-scenes.png'),
    );

    await renderGrid4x2(
      page,
      [
        'turn_gary_hero', 'turn_tom_hero', 'turn_briggs_hero', 'turn_stepmom_hero',
        'turn_gary_side', 'turn_tom_side', 'turn_briggs_side', 'turn_stepmom_side',
      ],
      540, 540,
      path.join(QC_DIR, 'gate2-v5-cast-turnaround.png'),
    );
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
