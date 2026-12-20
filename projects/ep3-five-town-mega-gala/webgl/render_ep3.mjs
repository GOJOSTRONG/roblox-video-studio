// Headless Chrome + Three.js WebGL Episode 3 Renderer
// Usage:
//   node render_ep3.mjs --gate2   (renders 9-shot Gate 2 visual QA sheet in ~8s!)
//   node render_ep3.mjs --video   (streams 1080x1920 @ 24fps WebGL frames directly to FFmpeg + -14 LUFS audio!)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJ_DIR = path.resolve(__dirname, '..');
const STUDIO_DIR = path.resolve(PROJ_DIR, '..', '..');
const SUITE_TEX = path.join(STUDIO_DIR, '.agents', 'skills', 'roblox-shorts-skill-suite', 'template', 'textures');
const AUDIO_MIX = path.join(PROJ_DIR, 'assets', 'audio', 'ep3-master-mix.wav');
const OUT_MP4 = path.join(STUDIO_DIR, 'export', 'shorts-9x16', 'ep3-five-town-mega-gala.mp4');
const QC_DIR = path.join(PROJ_DIR, 'qc');
fs.mkdirSync(QC_DIR, { recursive: true });
fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });

function findChrome() {
  const cands = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const c of cands) if (c && fs.existsSync(c)) return c;
  throw new Error('Chrome/Edge executable not found');
}

function findFFmpeg() {
  try { execSync('ffmpeg -version', { stdio: 'ignore' }); return 'ffmpeg'; } catch {}
  const base = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages');
  if (fs.existsSync(base)) {
    const dirs = fs.readdirSync(base).filter((d) => d.startsWith('Gyan.FFmpeg'));
    for (const d of dirs) {
      const p1 = path.join(base, d);
      for (const sub of fs.readdirSync(p1)) {
        const exe = path.join(p1, sub, 'bin', 'ffmpeg.exe');
        if (fs.existsSync(exe)) return exe;
      }
    }
  }
  throw new Error('ffmpeg not found');
}

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.wav': 'audio/wav',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      let filePath = null;
      if (urlPath === '/' || urlPath === '/index.html') filePath = path.join(__dirname, 'index.html');
      else if (urlPath.startsWith('/node_modules/')) filePath = path.join(__dirname, urlPath.slice(1));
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
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function main() {
  const mode = process.argv.includes('--video') ? 'video' : 'gate2';
  const fpsArg = process.argv.find((a) => a.startsWith('--fps='));
  const FPS = fpsArg ? Number(fpsArg.split('=')[1]) : 24;
  const { server, port } = await startServer();
  const chromePath = findChrome();
  const ffmpegBin = findFFmpeg();

  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
    args: [
      '--no-sandbox', '--disable-dev-shm-usage',
      '--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist',
      '--window-size=1080,1920',
    ],
  });

  try {
    const page = await browser.newPage();
    page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
    page.on('pageerror', (e) => console.error('[pageerror]', e));
    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0', timeout: 60000 });
    await page.waitForFunction(() => window.EP3_READY || window.EP3_ERROR, { timeout: 60000 });
    const err = await page.evaluate(() => window.EP3_ERROR);
    if (err) throw new Error('Scene init failed:\n' + err);

    const { dur, segs } = await page.evaluate(() => ({ dur: window.EP3_DUR, segs: window.EP3_SEGS }));
    const byId = Object.fromEntries(segs.map((s) => [s.id, s]));
    console.log(`[WebGL] Ready! Duration=${dur.toFixed(2)}s, ${segs.length} segments`);

    if (mode === 'gate2') {
      // Sample 9 iconic Episode 3 beats for mandatory Gate 2 QA contact sheet!
      const picks = [
        ['SHOT 1 — Pier & 5 Mayors', byId.e3_01.start + 1.4],
        ['SHOT 2 — Clue 1 Under-Pier Sign', byId.e3_04.start + 2.5],
        ['SHOT 3 — Briggs Snaps Bridge', byId.e3_05.start + 2.4],
        ['SHOT 4 — Raincoat Sterling', byId.e3_08.start + 3.0],
        ['SHOT 5 — 0.55s Silence Cosmic Eye', byId.drop.start + 0.25],
        ['SHOT 6 — 15,000 King Tuna Geyser', byId.e3_14.start + 1.8],
        ['SHOT 7 — HUSS! Mid-Air Spatulas', byId.e3_15.start + 0.7],
        ['SHOT 8 — 5 Stacked Golden Hats', byId.e3_19.start + 5.8],
        ['SHOT 9 — Sunset 100k Capital Hook', byId.e3_21.start + 3.8],
      ];
      const tmpFiles = [];
      for (let i = 0; i < picks.length; i++) {
        const [lbl, ts] = picks[i];
        await page.evaluate((t) => window.renderFrame(t), ts);
        const f = path.join(QC_DIR, `_g2_${i}.jpg`);
        const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
        fs.writeFileSync(f, buf);
        tmpFiles.push(f);
        console.log(`  [Gate2] ${i + 1}/9 @ ${ts.toFixed(2)}s (${lbl})`);
      }
      // Stitch 3x3 contact sheet with FFmpeg!
      const outSheet = path.join(QC_DIR, 'gate2-ep3-webgl-sheet.png');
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
      console.log(`[DONE] Gate 2 QA Sheet -> ${outSheet}`);
    } else {
      // FULL 1080x1920 MP4 VIDEO RENDER!
      const totalFrames = Math.ceil(dur * FPS);
      console.log(`[Video] Rendering ${totalFrames} frames @ ${FPS} FPS -> ${OUT_MP4}`);
      const ff = spawn(ffmpegBin, [
        '-y', '-loglevel', 'error',
        '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(FPS), '-i', '-',
        '-i', AUDIO_MIX,
        '-map', '0:v:0', '-map', '1:a:0',
        '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p',
        '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
        '-shortest', '-movflags', '+faststart',
        OUT_MP4,
      ], { stdio: ['pipe', 'inherit', 'inherit'] });

      const t0 = Date.now();
      for (let i = 0; i < totalFrames; i++) {
        const t = i / FPS;
        await page.evaluate((ts) => window.renderFrame(ts), t);
        const jpg = await page.screenshot({ type: 'jpeg', quality: 90 });
        if (!ff.stdin.write(jpg)) {
          await new Promise((r) => ff.stdin.once('drain', r));
        }
        if ((i + 1) % 120 === 0 || i === totalFrames - 1) {
          const el = (Date.now() - t0) / 1000;
          const rate = (i + 1) / Math.max(0.1, el);
          const eta = (totalFrames - i - 1) / Math.max(0.1, rate);
          console.log(`  [frame ${i + 1}/${totalFrames}] ${((i + 1) * 100 / totalFrames).toFixed(1)}% | ${rate.toFixed(1)} fps | ETA ${eta.toFixed(0)}s`);
        }
      }
      ff.stdin.end();
      await new Promise((res, rej) => ff.on('exit', (c) => (c === 0 ? res() : rej(new Error('ffmpeg video failed ' + c)))));
      console.log(`[DONE] Final Episode 3 MP4 -> ${OUT_MP4} (${fs.statSync(OUT_MP4).size.toLocaleString()} bytes)`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
