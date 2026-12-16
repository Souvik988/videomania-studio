#!/usr/bin/env node
// OpsGen motion kit — audio envelope for audio-reactive motion and beat-locked cuts.
//   node audio-env.mjs <audio> [--fps 30] [--out env.json]
// Writes { fps, duration, rms: [0..1 per frame], onsets: [s], bpm, beats: [s], bands: [[low, mid, high]], spectrum: [16 bands] }.
//   rms     loudness per frame (normalised to the 98th percentile) → MK.react / MK.envAt drive scale, glow, bars
//   onsets  sudden energy rises (hits, consonant attacks) → snap a pop, a flash or a shake to them
//   beats   the music's grid (tempo by autocorrelation of the onset curve) → land field flips and cuts on beats
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const src = args.find((a) => !a.startsWith('--'));
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
if (!src) { console.error('usage: node audio-env.mjs <audio> [--fps 30] [--out env.json]'); process.exit(1); }
const fps = +opt('--fps', 30), out = opt('--out', src.replace(/\.[^.]+$/, '') + '.env.json'), sr = 16000;

const pcm = spawnSync('ffmpeg', ['-v', 'error', '-i', src, '-ac', '1', '-ar', String(sr), '-f', 's16le', '-'], { maxBuffer: 1 << 30 }).stdout;
const a = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
const hop = Math.round(sr / fps), n = Math.floor(a.length / hop);
const rms = new Float64Array(n);
for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop; j < (i + 1) * hop; j++) s += (a[j] / 32768) ** 2; rms[i] = Math.sqrt(s / hop); }
const sorted = [...rms].sort((x, y) => x - y), ref = sorted[Math.floor(n * 0.98)] || 1;
const env = [...rms].map((v) => +Math.min(1, v / ref).toFixed(4));

// onset curve: positive change in log energy
const le = env.map((v) => Math.log1p(v * 50)), flux = le.map((v, i) => Math.max(0, v - (le[i - 1] ?? v)));
const mean = flux.reduce((s, v) => s + v, 0) / n, sd = Math.sqrt(flux.reduce((s, v) => s + (v - mean) ** 2, 0) / n);
const onsets = [];
for (let i = 1; i < n - 1; i++) if (flux[i] > mean + 1.8 * sd && flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1] && (!onsets.length || i / fps - onsets.at(-1) > 0.09)) onsets.push(+(i / fps).toFixed(3));

// tempo: autocorrelation of the onset curve over 70–180 bpm, then the best phase
let best = [0, 120];
for (let bpm = 70; bpm <= 180; bpm += 0.5) {
  const lag = (fps * 60) / bpm; let s = 0;
  for (const m of [1, 2, 4]) { const L = Math.round(lag * m); for (let i = 0; i + L < n; i++) s += flux[i] * flux[i + L]; }
  if (s > best[0]) best = [s, bpm];
}
const bpm = best[1], per = 60 / bpm;
let ph = 0, phs = -1;
for (let p = 0; p < per; p += 1 / fps) { let s = 0; for (let t = p; t < n / fps; t += per) s += flux[Math.round(t * fps)] || 0; if (s > phs) { phs = s; ph = p; } }
const beats = []; for (let t = ph; t < n / fps; t += per) beats.push(+t.toFixed(3));

// spectrum: 1024-point FFT per frame (Hann window) → 16 log-spaced bands + low/mid/high, each normalised to its p98
const N = 1024, half = N / 2, hann = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)));
const fft = (re, im) => { for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= N; len <<= 1) { const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang); for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } } } };
const edges = Array.from({ length: 17 }, (_, k) => Math.round(2 * Math.pow(half / 2, k / 16)));
const hz = (b) => (b * sr) / N, spectrum = [], bands = [];
for (let f = 0; f < n; f++) {
  const re = new Float64Array(N), im = new Float64Array(N), c = Math.floor(f * hop + hop / 2 - N / 2);
  for (let i = 0; i < N; i++) { const s = a[c + i] || 0; re[i] = (s / 32768) * hann[i]; }
  fft(re, im); const mag = new Float64Array(half); for (let i = 0; i < half; i++) mag[i] = Math.hypot(re[i], im[i]);
  spectrum.push(edges.slice(0, 16).map((e0, k) => { let s = 0; const e1 = Math.max(e0 + 1, edges[k + 1]); for (let i = e0; i < e1 && i < half; i++) s += mag[i]; return s / (e1 - e0); }));
  let lo = 0, mi = 0, hi = 0; for (let i = 1; i < half; i++) { const h = hz(i); if (h < 250) lo += mag[i]; else if (h < 2000) mi += mag[i]; else hi += mag[i]; } bands.push([lo, mi, hi]);
}
const norm = (rows, w) => { for (let k = 0; k < w; k++) { const col = rows.map((r) => r[k]).sort((x, y) => x - y), ref = col[Math.floor(col.length * 0.98)] || 1; rows.forEach((r) => { r[k] = +Math.sqrt(Math.min(1, r[k] / ref)).toFixed(3); }); } };
norm(spectrum, 16); norm(bands, 3);
writeFileSync(out, JSON.stringify({ fps, duration: +(n / fps).toFixed(3), rms: env, onsets, bpm, beats, bands, spectrum }));
console.log(`${out}: ${n} frames, ${onsets.length} onsets, ${bpm} bpm, ${beats.length} beats`);
