// Automated Visual Turnaround, 15-Part Audit, Console-Error & 60 FPS Check
// for projects/r15-detailed-character/index.html
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..', '..');
const PUP_PATH = path.join(STUDIO_ROOT, 'projects', 'carry-my-bags-ep1-real-world', 'webgl', 'node_modules', 'puppeteer-core', 'lib', 'esm', 'puppeteer', 'puppeteer-core.js');
const QC_DIR = path.join(__dirname, 'qc');
fs.mkdirSync(QC_DIR, { recursive: true });

function startServer() {
  return new Promise((res) => {
    const server = http.createServer((req, resp) => {
      const p = path.join(__dirname, req.url === '/' ? 'index.html' : req.url.split('?')[0].slice(1));
      if (!fs.existsSync(p)) { resp.writeHead(404); resp.end('404'); return; }
      resp.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : 'text/javascript' });
      fs.createReadStream(p).pipe(resp);
    });
    server.listen(0, '127.0.0.1', () => res({ server, port: server.address().port }));
  });
}

async function main() {
  const puppeteer = (await import(pathToFileURL(PUP_PATH).href)).default;
  const { server, port } = await startServer();
  const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: 'new',
    defaultViewport: { width: 960, height: 1080, deviceScaleFactor: 1 },
    args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=d3d11'],
  });

  const errors = [];
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`CONSOLE_ERROR: ${m.text()}`); });

    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
    await page.waitForFunction(() => window.STUDIO_READY, { timeout: 60000 });

    // Measure live FPS over 60 requestAnimationFrame ticks
    const fps = await page.evaluate(() => new Promise((resolve) => {
      let n = 0; const t0 = performance.now();
      function step() {
        n++;
        if (n >= 60) resolve(Math.round((n * 1000) / Math.max(1, performance.now() - t0)));
        else requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }));

    const audit = await page.evaluate(() => window.__R15_STUDIO__.audit());
    console.log('=== R15 STUDIO AUDIT ===', JSON.stringify({ ...audit, liveFps: fps, errorCount: errors.length }, null, 2));
    if (errors.length) console.error('ERRORS:', errors);

    const shots = [
      { id: '1_front_closeup', opts: { animation: 'Idle', t: 0.2, camPos: [0.0, 1.56, 1.48], camLook: [0, 1.56, 0], wireframe: false, partNames: false } },
      { id: '2_3q_full',       opts: { animation: 'Idle', t: 0.4, camPos: [1.55, 1.38, 2.75], camLook: [0, 1.02, 0] } },
      { id: '3_side_profile',  opts: { animation: 'Idle', t: 0.4, camPos: [2.45, 1.45, 0.15], camLook: [0, 1.25, 0] } },
      { id: '4_back_top_scalp',opts: { animation: 'Idle', t: 0.4, camPos: [-0.85, 2.38, -1.35], camLook: [0, 1.62, 0] } },
      { id: '5_walk_curled',   opts: { animation: 'Walk', t: 0.85, hairCount: 224, hairLength: 0.46, hairCurl: 0.65, hairColor: '#232836', camPos: [1.85, 1.25, 2.45], camLook: [0, 0.98, 0] } },
      { id: '6_wave_labels',   opts: { animation: 'Wave', t: 0.35, hairCount: 196, hairLength: 0.36, hairCurl: 0.22, hairColor: '#e6b84c', wireframe: false, partNames: true, camPos: [-0.35, 1.32, 3.65], camLook: [0.22, 1.02, 0] } },
    ];

    const files = [];
    for (const sh of shots) {
      await page.evaluate((o) => window.__R15_STUDIO__.setState(o), sh.opts);
      const out = path.join(QC_DIR, `_${sh.id}.png`);
      await page.screenshot({ path: out });
      files.push(out);
      console.log(`  [Captured] ${sh.id}`);
    }

    // Tile 3x2 contact sheet
    const sheet = path.join(QC_DIR, 'r15-detailed-studio-qc.png');
    const ffArgs = ['-y', '-loglevel', 'error'];
    for (const f of files) ffArgs.push('-i', f);
    ffArgs.push(
      '-filter_complex',
      '[0:v]scale=480:540[v0];[1:v]scale=480:540[v1];[2:v]scale=480:540[v2];' +
      '[3:v]scale=480:540[v3];[4:v]scale=480:540[v4];[5:v]scale=480:540[v5];' +
      '[v0][v1][v2]hstack=3[r0];[v3][v4][v5]hstack=3[r1];[r0][r1]vstack=2[out]',
      '-map', '[out]', '-frames:v', '1', sheet,
    );
    await new Promise((res, rej) => {
      const p = spawn('ffmpeg', ffArgs, { stdio: 'inherit' });
      p.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
    });
    for (const f of files) fs.unlinkSync(f);
    console.log(`[DONE] ${sheet}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
