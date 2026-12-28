// 配樂試聽：第 1 章的「探索 → 警戒 → 交火 → 收尾」，純合成，輸出 wav。用法：node tools/music-demo.mjs 輸出.wav
import fs from 'fs'; import { SR, rain, city } from '../src/gfx/synth.js';
const TAU = Math.PI * 2, BPM = 84, B = 60 / BPM, BAR = B * 4, BARS = 22, N = Math.ceil((BARS * BAR + 4) * SR), hz = m => 440 * 2 ** ((m - 69) / 12);
let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, wn = () => rnd() * 2 - 1;
const bus = () => [new Float32Array(N), new Float32Array(N)], dry = bus(), wet = bus();
/** f(t, i) 產生一個音；pan -1..1；send 送去殘響的量 */
function note(at, dur, g, pan, send, f) { const s = at * SR | 0, n = Math.min(N - s, dur * SR | 0), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < n; i++) { const v = f(i / SR, i) * g * Math.min(1, (n - i) / 400); dry[0][s + i] += v * l; dry[1][s + i] += v * r; wet[0][s + i] += v * l * send; wet[1][s + i] += v * r * send; } }
const lp = () => { let a = 0, b = 0; return (x, fc, q = .8) => { const g = Math.tan(Math.PI * Math.min(.4, fc / SR)), k = 1 / q, a1 = 1 / (1 + g * (g + k)), v1 = a1 * (a + g * (x - b)), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return v2; }; };
/** 去掉刺耳混疊的鋸齒波 */
const saw = f => { let p = rnd(); const d = f / SR; return () => { p += d; if (p >= 1) p -= 1; let v = 2 * p - 1; if (p < d) { const t = p / d; v -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) / d; v -= t * t + t + t + 1; } return v; }; };
const pad = (at, dur, m, g, pan, fc) => { const o = [-.06, .05, .11].map(c => saw(hz(m + c))), F = lp(); note(at, dur + 1.6, g, pan, .7, t => F(o[0]() + o[1]() + o[2](), fc * (1 + .25 * Math.sin(t * .9 + pan * 3))) * Math.min(1, t / 1.1) * Math.min(1, Math.max(0, (dur + 1.6 - t) / 1.6))); };
const bass = (at, dur, m, g, fc) => { const o = saw(hz(m)), F = lp(); let p = 0; note(at, dur, g, 0, .04, t => { p += TAU * hz(m) / SR; return Math.tanh((F(o(), 90 + fc * Math.exp(-t / .09), 1.5) + .38 * Math.sin(p)) * 1.5) * Math.min(1, t * 300) * Math.min(1, (dur - t) * 60); }); };
const keys = (at, m, g, pan) => { let p = 0; const w = TAU * hz(m) / SR; for (let e = 0; e < 4; e++) { p = 0; note(at + e * B * .75, 2.2, g * .45 ** e, pan * (e % 2 ? -1 : 1), .8, t => { p += w; return Math.sin(p + 1.1 * Math.exp(-t / .22) * Math.sin(p)) * Math.min(1, t * 160) * Math.exp(-t / .7); }); } };
const kick = (at, g) => { let p = 0; note(at, .4, g, 0, .03, t => { p += TAU * (44 + 95 * Math.exp(-t / .028)) / SR; return Math.tanh(Math.sin(p) * 1.6) * Math.exp(-t / .13) * Math.min(1, t * 900); }); };
const snare = (at, g) => { const F = lp(), H = lp(); let p = 0; note(at, .35, g, .05, .35, t => { p += TAU * 176 / SR; const n = wn(); return (F(n, 5200) - H(n, 700)) * Math.exp(-t / .075) + .5 * Math.sin(p) * Math.exp(-t / .045); }); };
const hat = (at, g, pan, k = .018) => { const F = lp(), T = lp(); note(at, k * 7, g, pan, .08, t => { const n = T(wn(), 9500); return (n - F(n, 6200)) * Math.exp(-t / k); }); };
const riser = (at, dur, g) => { const F = lp(); note(at, dur, g, 0, .5, t => F(wn(), 200 + 3600 * (t / dur) ** 2, 2) * (t / dur) ** 2); };
const CH = [[38, 53, 57, 60, 64], [34, 53, 57, 58, 62], [31, 50, 55, 58, 65], [33, 52, 55, 57, 62]], MEL = [[69, 0], [72, 1.5], [65, 2.5], [64, 0], [62, 2], [70, .5], [67, 2.5], [64, 1]];
for (let b = 0; b < BARS; b++) {
  const at = b * BAR, [root, ...tri] = CH[b % 4], part = b < 8 ? 0 : b < 12 ? 1 : b < 20 ? 2 : 3;
  tri.forEach((m, i) => pad(at, BAR, m, part === 2 ? .046 : .052, (i - 1.5) * .5, part === 0 ? 1100 : part === 1 ? 1500 : 2400)); let p = 0; note(at, BAR, part === 0 ? .075 : .03, 0, 0, t => { p += TAU * hz(root) / SR; return Math.sin(p) * Math.min(1, t * 6) * Math.min(1, (BAR - t) * 8); });
  if (part !== 2 || b % 2) { const [m, d] = MEL[b % 8]; keys(at + d * B, m, part === 2 ? .08 : .12, b % 2 ? .4 : -.35); if (b % 4 === 1) keys(at + (d + 1.5) * B, m - 5, .05, .1); }
  if (part === 1) { for (let s = 0; s < 8; s++) bass(at + s * B / 2, B * .42, root, .09 + .012 * (b - 8), 700); kick(at, .42); kick(at + 2.5 * B, .3); for (let s = 0; s < 4; s++) hat(at + (s + .5) * B, .22, .3); }
  if (part === 2) { const P = [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 12, 0, 10, 0, 7, 12]; for (let s = 0; s < 16; s++) if (s % 4 || s === 0 || s === 8) bass(at + s * B / 4, B * .21, root + P[s], .15, 1100 + 500 * Math.sin((b * 16 + s) * .11)); for (const k of [0, 1.75, 2.5]) kick(at + k * B, .40); if (b % 2) kick(at + 3.75 * B, .4); snare(at + B, .44); snare(at + 3 * B, .46); for (let s = 0; s < 16; s++) hat(at + s * B / 4 + (s % 2 ? .012 : 0), s % 4 === 2 ? .34 : .17, s % 2 ? .35 : -.25, s % 8 === 6 ? .05 : .016); }
  if (b === 11) { riser(at, BAR, .20); for (let s = 0; s < 6; s++) snare(at + (2.5 + s / 4) * B, .06 + s * .035); } if (part === 3 && b === 20) kick(at, .5);
}
/** 殘響：八條互相餵回的延遲 */
const D = [1693, 1979, 2269, 2647, 3011, 3407, 3761, 4159], L = D.map(d => new Float32Array(d)), z = D.map(() => 0), out = bus();
for (let i = 0; i < N; i++) { const y = D.map((d, k) => L[k][i % d]), s = y.reduce((a, b) => a + b) / 4; y.forEach((v, k) => { z[k] += .38 * ((v - s) * .86 - z[k]); L[k][i % D[k]] = z[k] + wet[k % 2][i] * .5; }); out[0][i] = dry[0][i] + (y[0] + y[2] + y[4] + y[6]) * .42; out[1][i] = dry[1][i] + (y[1] + y[3] + y[5] + y[7]) * .42; }
// 底下鋪遊戲裡原本的雨聲與城市低頻
const R = rain(0), C = city(); for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) out[c][i] += R[c][i % R[c].length] * .055 + C[c][i % C[c].length] * .07;
let m = 0; for (const x of out) for (let i = 0; i < N; i++) { x[i] = Math.tanh(x[i] * 1.25) * Math.min(1, (N - i) / (SR * 3)); m = Math.max(m, Math.abs(x[i])); }
const b = Buffer.alloc(44 + N * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) b.writeInt16LE(out[c][i] / m * .89 * 32767 | 0, 44 + i * 4 + c * 2); fs.writeFileSync(process.argv[2] || 'music-demo.wav', b);
const rms = (a, z) => { let e = 0; for (let i = a * BAR * SR | 0; i < z * BAR * SR; i++) e += (out[0][i] / m) ** 2; return (10 * Math.log10(e / ((z - a) * BAR * SR))).toFixed(1); }; console.log('長度', (N / SR).toFixed(0) + 's', '峰值', m.toFixed(2), '各段音量 dB：探索', rms(0, 8), '警戒', rms(8, 12), '交火', rms(12, 20), '收尾', rms(20, 22), 'NaN', out[0].some(Number.isNaN));
