// Renders TWO 9-Panel (18-Shot) Detailed Scene & Prop Preview Sheets for 'CAT KING'
// with Automated Three.js Raycaster Camera-Occlusion Verification!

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

async function renderGrid3x3(page, shotIds, outPng) {
  const files = [];
  let clearCount = 0;
  for (let i = 0; i < shotIds.length; i++) {
    const res = await page.evaluate((id) => window.renderCatKingShot(id), shotIds[i]);
    const f = path.join(QC_DIR, `_tmp_${path.basename(outPng)}_${i}.jpg`);
    fs.writeFileSync(f, Buffer.from(res.jpg, 'base64'));
    files.push(f);
    if (res.sight.clear) clearCount++;
    const tag = res.sight.clear ? '[CLEAR]' : `[OCCLUDED by ${res.sight.hit} @ ${res.sight.dist}/${res.sight.targetDist}]`;
    console.log(`  [QA] ${i + 1}/9 ${shotIds[i].padEnd(25)} ${tag}`);
  }
  const ffArgs = ['-y', '-loglevel', 'error'];
  for (const f of files) ffArgs.push('-i', f);
  ffArgs.push(
    '-filter_complex',
    '[0:v]scale=420:746[v0];[1:v]scale=420:746[v1];[2:v]scale=420:746[v2];' +
    '[3:v]scale=420:746[v3];[4:v]scale=420:746[v4];[5:v]scale=420:746[v5];' +
    '[6:v]scale=420:746[v6];[7:v]scale=420:746[v7];[8:v]scale=420:746[v8];' +
    '[v0][v1][v2]hstack=inputs=3[r0];[v3][v4][v5]hstack=inputs=3[r1];[v6][v7][v8]hstack=inputs=3[r2];' +
    '[r0][r1][r2]vstack=inputs=3[out]',
    '-map', '[out]', '-frames:v', '1', outPng,
  );
  await new Promise((res, rej) => {
    const p = spawn('ffmpeg', ffArgs, { stdio: 'inherit' });
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg failed ' + c))));
  });
  for (const f of files) fs.unlinkSync(f);
  console.log(`[DONE] ${outPng} (${clearCount}/9 CLEAR)`);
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

    await renderGrid3x3(page, [
      's01_hallway_wide', 's02_briggs_tiger', 's03_scanner_overflow',
      's04_hallway_laugh', 's05_tom_statue', 's06_rooftop_rain',
      's07_kitten_hatch', 's08_arena_wide', 's09_tiger_lunge',
    ], path.join(QC_DIR, 'gate2-cat-king-scenes-1.png'));

    await renderGrid3x3(page, [
      's10_twist1_eye', 's11_tiger_bows', 's12_evelyn_crimson',
      's13_tom_portal', 's14_vault_replay', 's15_starlight_merge',
      's16_cat_king_finale', 's17_props_closeup', 's18_beast_statue_closeup',
    ], path.join(QC_DIR, 'gate2-cat-king-scenes-2.png'));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
