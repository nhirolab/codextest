// Renders showreel/index.html to an MP4: 450 exact frames (15 s at 30 fps)
// plus a synthesized soundtrack timed to the cuts.
//
//   node showreel/render.mjs [out.mp4]
//
// Needs Playwright (global install is fine) and ffmpeg (FFMPEG env var, or
// imageio-ffmpeg's bundled binary, or ffmpeg on PATH).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] || path.join(here, 'claude-showreel.mp4'));
const W = 1920, H = 1080, FPS = 30, DUR = 15, FRAMES = FPS * DUR, SR = 48000;

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  try { return require('playwright'); } catch {}
  const globalRoot = execFileSync('npm', ['root', '-g']).toString().trim();
  return require(path.join(globalRoot, 'playwright'));
}

function findFfmpeg() {
  if (process.env.FFMPEG) return process.env.FFMPEG;
  try {
    return execFileSync('python3', ['-c', 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())']).toString().trim();
  } catch {}
  return 'ffmpeg';
}

// ---------- soundtrack ----------
function soundtrack() {
  const n = SR * DUR;
  const L = new Float32Array(n), R = new Float32Array(n);
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const add = (i, v, pan = 0) => {
    if (i < 0 || i >= n) return;
    L[i] += v * (1 - Math.max(0, pan)); R[i] += v * (1 + Math.min(0, pan));
  };

  const blip = (t0, freq, dur, amp) => {
    const s0 = Math.floor(t0 * SR);
    for (let k = 0; k < dur * SR; k++) {
      const t = k / SR;
      const env = Math.min(1, t * 400) * Math.exp(-t * 6 / dur);
      add(s0 + k, Math.sin(2 * Math.PI * freq * t) * env * amp);
    }
  };
  const kick = (t0, amp = 0.9) => {
    const s0 = Math.floor(t0 * SR);
    let ph = 0;
    for (let k = 0; k < 0.45 * SR; k++) {
      const t = k / SR;
      const f = 42 + 110 * Math.exp(-t * 28);
      ph += 2 * Math.PI * f / SR;
      const click = t < 0.004 ? rnd() * (1 - t / 0.004) * 0.5 : 0;
      add(s0 + k, (Math.sin(ph) * Math.exp(-t * 7) + click) * amp);
    }
  };
  const impact = t0 => {
    kick(t0, 1);
    const s0 = Math.floor(t0 * SR);
    let lp = 0;
    for (let k = 0; k < 0.8 * SR; k++) {
      const t = k / SR;
      lp += (rnd() - lp) * 0.08;
      add(s0 + k, lp * Math.exp(-t * 5) * 0.9, 0);
    }
  };
  const tick = (t0, freq, amp, pan) => {
    const s0 = Math.floor(t0 * SR);
    for (let k = 0; k < 0.07 * SR; k++) {
      const t = k / SR;
      add(s0 + k, (Math.sin(2 * Math.PI * freq * t) + 0.3 * rnd()) * Math.exp(-t * 70) * amp, pan);
    }
  };
  const hat = (t0, amp, pan) => {
    const s0 = Math.floor(t0 * SR);
    let prev = 0;
    for (let k = 0; k < 0.05 * SR; k++) {
      const x = rnd(); const hp = x - prev; prev = x;
      add(s0 + k, hp * Math.exp(-k / SR * 90) * amp, pan);
    }
  };
  const snare = (t0, amp) => {
    const s0 = Math.floor(t0 * SR);
    for (let k = 0; k < 0.18 * SR; k++) {
      const t = k / SR;
      const body = Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 30);
      add(s0 + k, (rnd() * 0.8 + body) * Math.exp(-t * 22) * amp);
    }
  };
  // filtered noise that opens up and lands on a cut
  const whoosh = (t0, t1, amp) => {
    const s0 = Math.floor(t0 * SR), len = Math.floor((t1 - t0) * SR);
    let lp = 0;
    for (let k = 0; k < len; k++) {
      const p = k / len;
      lp += (rnd() - lp) * (0.01 + 0.35 * p * p);
      const env = Math.pow(p, 2.2);
      add(s0 + k, lp * env * amp, Math.sin(p * Math.PI * 3) * 0.5);
    }
  };
  const tone = (t0, t1, freq, amp, attack, release, pan = 0) => {
    const s0 = Math.floor(t0 * SR), len = Math.floor((t1 - t0) * SR);
    for (let k = 0; k < len; k++) {
      const t = k / SR;
      const env = Math.min(1, t / attack) * Math.min(1, (t1 - t0 - t) / release);
      const v = Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(2 * Math.PI * freq * 2.003 * t);
      add(s0 + k, v * env * amp, pan);
    }
  };

  // shot 1: countdown blips, then the swell into the first cut
  [0, 0.5, 1.0].forEach(t => blip(t, 1000, 0.12, 0.35));
  whoosh(1.1, 1.8, 0.7);
  // cuts
  [1.8, 4.4, 7.2, 9.8].forEach(impact);
  // shot 2: each letter lands, then the squash
  for (let i = 0; i < 6; i++) tick(1.8 + 0.05 + i * 0.07 + 0.36, 520 + i * 60, 0.45, (i - 2.5) / 3);
  [3.4, 3.55].forEach((t, i) => blip(t, 180 - i * 40, 0.2, 0.35));
  whoosh(4.0, 4.4, 0.6);
  // shots 3-4: a pulse at 120 bpm with offbeat hats
  for (let t = 4.4; t < 9.75; t += 0.5) { if (t > 4.45) kick(t, 0.6); hat(t + 0.25, 0.25, 0.4); }
  // shot 3: a pluck for each shape the morph passes through
  [5.0, 5.55, 6.1, 6.6].forEach((t, i) => blip(t, [440, 554, 659, 880][i], 0.35, 0.22));
  whoosh(6.8, 7.2, 0.7);
  // shot 4: the dots snap into the word
  whoosh(8.0, 8.5, 0.35); blip(8.5, 1320, 0.25, 0.2); blip(8.55, 1760, 0.25, 0.15);
  whoosh(9.4, 9.8, 0.6);
  // shot 5: one hit per principle
  for (let k = 0; k < 7; k++) { snare(9.8 + k * 0.3, 0.45); kick(9.8 + k * 0.3, 0.45); hat(9.95 + k * 0.3, 0.2, -0.4); }
  whoosh(11.4, 12.0, 0.8);
  // shot 6: impact and a resolving chord that fades with the picture
  impact(12.0);
  [220, 277.18, 329.63, 440, 554.37].forEach((f, i) => tone(12.0, 15, f, 0.09, 0.05 + i * 0.03, 1.6, (i - 2) / 4));
  tone(1.8, 12.0, 55, 0.12, 0.6, 0.4);

  // master: soft clip, normalize to -1 dBFS, fade the tail
  let peak = 0;
  for (let i = 0; i < n; i++) { L[i] = Math.tanh(L[i] * 1.1); R[i] = Math.tanh(R[i] * 1.1); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  const gain = 0.89 / (peak || 1);
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const fade = Math.min(1, (n - i) / (0.4 * SR), i / (0.005 * SR));
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * gain * fade)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * gain * fade)) * 32767), 46 + i * 4);
  }
  return buf;
}

// ---------- picture ----------
function serve() {
  const types = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(here, rel);
    if (!file.startsWith(here) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
const wav = path.join(tmp, 'soundtrack.wav');
fs.writeFileSync(wav, soundtrack());

const server = await serve();
const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?render`);
await page.evaluate(() => window.reel.ready);
const fontsOk = await page.evaluate(() => document.fonts.check('800 100px "Bricolage Grotesque"') && document.fonts.check('500 20px "IBM Plex Mono"'));
if (!fontsOk) throw new Error('Fonts did not load; frames would use fallback faces.');

const ff = spawn(findFfmpeg(), [
  '-y', '-loglevel', 'error',
  '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
  '-i', wav,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-tune', 'animation',
  '-c:a', 'aac', '-b:a', '192k',
  '-movflags', '+faststart', '-shortest', out,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`))));

for (let f = 0; f < FRAMES; f++) {
  const b64 = await page.evaluate(t => {
    window.reel.renderAt(t);
    return document.getElementById('reel').toDataURL('image/png').split(',')[1];
  }, f / FPS);
  if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 30 === 0) process.stdout.write(`\rframe ${f}/${FRAMES}`);
}
ff.stdin.end();
await done;
await browser.close();
server.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nwrote ${out}`);
