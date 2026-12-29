// Renders 3 Studio Turnaround QA Contact Sheets (4x2 grids) for all 4 v10 seamless-skinned GLBs:
//   1. gate2-v10-front-34.png      (Front Head/Hair Close-Up + Full 3/4 Hero)
//   2. gate2-v10-hair-shoes.png    (3/4 High Hair Sculpt + Macro Sculpted 3D Shoes)
//   3. gate2-v10-seamless-bend.png (Torso Seam Macro + 85-deg Elbow/70-deg Knee/Spine Bend Stress)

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
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  for (const c of ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Chrome not found');
}

async function renderGrid4x2(page, shots, outPng) {
  const files = [];
  for (let i = 0; i < shots.length; i++) {
    const [charId, kind] = shots[i];
    const b64 = await page.evaluate((cid, sk) => window.renderShotJpg(cid, sk, 0.94), charId, kind);
    const f = path.join(QC_DIR, `_tmp_${path.basename(outPng)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(b64, 'base64'));
    files.push(f);
    console.log(`  [QA] ${i + 1}/${shots.length} ${charId} :: ${kind}`);
  }
  const ffArgs = ['-y', '-loglevel', 'error'];
  for (const f of files) ffArgs.push('-i', f);
  ffArgs.push(
    '-filter_complex',
    '[0:v]scale=540:540[v0];[1:v]scale=540:540[v1];[2:v]scale=540:540[v2];[3:v]scale=540:540[v3];' +
    '[4:v]scale=540:540[v4];[5:v]scale=540:540[v5];[6:v]scale=540:540[v6];[7:v]scale=540:540[v7];' +
    '[v0][v1][v2][v3]hstack=inputs=4[r0];[v4][v5][v6][v7]hstack=inputs=4[r1];[r0][r1]vstack=inputs=2[out]',
    '-map', '[out]', '-frames:v', '1', outPng,
  );
  await new Promise((res, rej) => {
    const p = spawn('ffmpeg', ffArgs, { stdio: 'inherit' });
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg failed ' + c))));
  });
  for (const f of files) fs.unlinkSync(f);
  console.log(`[DONE] Turnaround Sheet -> ${outPng}`);
}

async function main() {
  const { server, port } = await startServer();
  const puppeteer = (await import(pathToFileURL(path.join(LOCAL_NM, 'puppeteer-core', 'lib', 'esm', 'puppeteer', 'puppeteer-core.js')).href)).default;
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: 'new',
    protocolTimeout: 240000,
    defaultViewport: { width: 720, height: 720, deviceScaleFactor: 1 },
    args: [
      '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
      '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--enable-webgl', '--ignore-gpu-blocklist',
    ],
  });
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error('[pageerror]', e));
    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.waitForFunction(() => window.SCENE_READY || window.SCENE_ERROR, { timeout: 120000 });
    const err = await page.evaluate(() => window.SCENE_ERROR);
    if (err) throw new Error('v10 turnaround failed:\n' + err);
    const stats = await page.evaluate(() => window.CAST_STATS);
    console.log('[STATS] Loaded v10 Skinned GLB bounds:', JSON.stringify(stats));

    const chars = ['gary', 'briggs', 'pearl', 'tom'];
    await renderGrid4x2(
      page,
      [...chars.map((c) => [c, 'front_head']), ...chars.map((c) => [c, 'hero_34'])],
      path.join(QC_DIR, 'gate2-v10-front-34.png'),
    );
    await renderGrid4x2(
      page,
      [...chars.map((c) => [c, 'hair_side_top']), ...chars.map((c) => [c, 'shoe_macro'])],
      path.join(QC_DIR, 'gate2-v10-hair-shoes.png'),
    );
    await renderGrid4x2(
      page,
      [...chars.map((c) => [c, 'torso_macro']), ...chars.map((c) => [c, 'bend_stress'])],
      path.join(QC_DIR, 'gate2-v10-seamless-bend.png'),
    );
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
