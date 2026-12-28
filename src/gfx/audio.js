// 播放端：把合成好的樣本放到 3D 位置上，加上距離、空氣衰減、遮擋與環境殘響
import { SR, gunshot, zap, SOUNDS, rain, city, impulse } from './synth.js';
import { MOBILE } from './actors.js';

let ac = null, main, dryB, wet = [], amb = {}, vol = .7, live = 0, inside = false, ear = { x: 0, y: 0, z: 0 }, occl = () => false, muf, tin = 0, moving = 0, dryAir = false; const B = {}, last = {};
const VARS = { stepWet: 4, stepDry: 4, stepMetal: 6, stepPlate: 6, hitWall: 3, hitMetal: 3, ricochet: 3, hitBody: 3, hitHelm: 2, hitShield: 2, bounce: 3, casing: 3, hurt: 2, magOut: 2, magIn: 2, bolt: 2, shell: 3, dry: 1, land: 2 };
/** 載入時先算好波形；分批做，不卡住畫面 */
let raw = null, style = 0; export async function prepare() {
  if (raw) return; raw = {}; const jobs = []; for (let w = 0; w < 6; w++) { for (let v = 0; v < (MOBILE ? 3 : 5); v++) jobs.push([`gun${w}`, () => gunshot(w, v, style)]); if (w < 3) jobs.push([`zap${w}`, () => zap(w)]); } for (const k in SOUNDS) for (let v = 0; v < (VARS[k] || 1); v++) jobs.push([k, () => SOUNDS[k](v)]); jobs.push(['rain', () => rain(0)], ['roof', () => rain(1)], ['city', city], ['ir0', () => impulse(0)], ['ir1', () => impulse(1)]);
  let t = performance.now(); for (const [k, f] of jobs) { (raw[k] ||= []).push(f()); if (performance.now() - t > 14) { await new Promise(r => setTimeout(r)); t = performance.now(); } } if (ac) wire();
}
const load = k => B[k] ||= raw?.[k]?.map(ch => { const b = ac.createBuffer(ch.length, ch[0].length, SR); ch.forEach((x, i) => b.copyToChannel(x, i)); return b; });
/** 殘響樣本的取樣率一定要跟音效裝置相同（很多電腦是 48000） */
function resample(ch) { const r = SR / ac.sampleRate, n = ch[0].length / r | 0, b = ac.createBuffer(2, n, ac.sampleRate); ch.forEach((x, c) => { const o = b.getChannelData(c); for (let i = 0; i < n; i++) { const p = i * r, k = p | 0; o[i] = x[k] + ((x[k + 1] || 0) - x[k]) * (p - k); } }); return b; }
let wired = false; function wire() {
  if (wired || !raw?.ir1) return; [0, 1].forEach(i => { const c = ac.createConvolver(); c.buffer = resample(raw['ir' + i][0]); const g = ac.createGain(); g.gain.value = 0; c.connect(g); g.connect(muf); wet[i] = { in: c, g }; });
  for (const [k, v] of [['rain', .30], ['roof', 0], ['city', .5]]) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = load(k)[0]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(muf); s.start(); amb[k] = { g, v }; } wired = true;
}
export function audioUnlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); main = ac.createGain(); main.gain.value = vol; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 9; lim.attack.value = .002; lim.release.value = .14; muf = ac.createBiquadFilter(); muf.type = 'lowpass'; muf.frequency.value = 20000; dryB = ac.createGain(); dryB.connect(muf); muf.connect(lim); lim.connect(main); main.connect(ac.destination); wire();
  } catch (e) { ac = null; }
}
/** o: { pos, gain, rate, wet, when, ref 幾公尺內不衰減, pan } */
function play(k, o = {}) {
  if (!ac || ac.state !== 'running') return; const L = load(k); if (!L) return; let g = o.gain ?? 1, delay = o.when || 0, lp = 0, d = 0;
  if (o.pos) { d = Math.hypot(o.pos.x - ear.x, o.pos.y - ear.y, o.pos.z - ear.z); const r = o.ref || 3; g *= r / Math.max(r, d); if (g < .012) return; delay += d / 343; lp = 18000 * Math.exp(-d / 55); if (d > 3 && occl(o.pos)) { lp = Math.min(lp, 1300); g *= .6; } }
  if (live > (MOBILE ? 22 : 44) && g < .3) return; let i = Math.random() * L.length | 0; if (L.length > 1 && i === last[k]) i = (i + 1) % L.length; last[k] = i;
  const s = ac.createBufferSource(), t = ac.currentTime + delay, a = ac.createGain(); s.buffer = L[i]; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - .5) * .05); a.gain.value = g; let n = s; if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(350, lp); n.connect(f); n = f; } n.connect(a); n = a;
  if (o.pos && d > .8) { const p = ac.createPanner(); p.panningModel = MOBILE ? 'equalpower' : 'HRTF'; p.rolloffFactor = 0; if (p.positionX) { p.positionX.value = o.pos.x; p.positionY.value = o.pos.y; p.positionZ.value = o.pos.z; } else p.setPosition(o.pos.x, o.pos.y, o.pos.z); n.connect(p); n = p; }
  n.connect(dryB); if (wired && o.wet !== 0) { const w = ac.createGain(); w.gain.value = (o.wet ?? .25) * (o.pos ? Math.min(2.2, 1 + d / 25) : 1); n.connect(w); w.connect(wet[inside ? 1 : 0].in); }
  live++; s.onended = () => { live--; }; s.start(t);
}
const RD = [{ list: [['magOut', .10], ['magIn', .60], ['bolt', .82]] }, { list: [['shell', .12], ['shell', .32], ['shell', .52], ['bolt', .80]] }, { list: [['bolt', .06], ['magOut', .28], ['magIn', .62], ['bolt', .84]] }, { list: [['magOut', .10], ['magIn', .58], ['bolt', .84]] }, { list: [['bolt', .05], ['magOut', .18], ['shell', .40], ['magIn', .58], ['shell', .72], ['bolt', .90]] }, { list: [['bolt', .06], ['shell', .22], ['shell', .36], ['shell', .50], ['shell', .64], ['magIn', .84]] }];
export const SFX = {
  air(rainy) { dryAir = !rainy; },
  /** 換槍聲風格：只重算槍聲；試聽時直接開一槍 */
  gunStyle(n, demo) { if (n !== style) { style = n; if (raw?.ir1) for (let w = 0; w < 6; w++) { raw['gun' + w] = raw['gun' + w].map((_, v) => gunshot(w, v, n)); delete B['gun' + w]; } } if (demo) { SFX.fire(0); play('gun0', { gain: .62, when: .14, wet: .3 }); play('gun1', { gain: .8, when: .9, wet: .4 }); play('gun2', { gain: .85, when: 2.1, wet: .5 }); } },
  volume(v) { vol = v; if (main) main.gain.setTargetAtTime(v, ac.currentTime, .03); },
  /** 每格更新：耳朵位置、室內外、遮擋判斷 */
  listen(cam, dir, indoor, occluded, on) {
    ear = cam; occl = occluded; if (!ac) return; const l = ac.listener, t = ac.currentTime; if (l.positionX) { l.positionX.value = cam.x; l.positionY.value = cam.y; l.positionZ.value = cam.z; l.forwardX.value = dir.x; l.forwardY.value = dir.y; l.forwardZ.value = dir.z; l.upY.value = 1; } else { l.setPosition(cam.x, cam.y, cam.z); l.setOrientation(dir.x, dir.y, dir.z, 0, 1, 0); }
    if (!wired || (moving = (moving + 1) % 8)) return; inside = indoor; const k = on ? 1 : .25; wet[0].g.gain.setTargetAtTime(.55, t, .1); wet[1].g.gain.setTargetAtTime(.6, t, .1); amb.rain.g.gain.setTargetAtTime((dryAir ? 0 : indoor ? .045 : .22) * k, t, .35); amb.roof.g.gain.setTargetAtTime((indoor && !dryAir ? .28 : 0) * k, t, .35); amb.city.g.gain.setTargetAtTime((dryAir ? .5 : indoor ? .16 : .34) * k, t, .5);
    tin = Math.max(0, tin - 8 / 60); muf.frequency.setTargetAtTime(tin > 0 ? 420 + 6000 * (1 - Math.min(1, tin / 1.6)) ** 2 : 20000, t, .12);
  },
  fire(wi, pos = null) { const p = pos ? { pos, ref: [9, 12, 18, 8, 12, 9][wi] } : {}; play('gun' + wi, { ...p, gain: pos ? .7 : [.52, .74, .8, .42, .58, .62][wi], wet: [.30, .42, .6, .24, .34, .40][wi] }); if (wi === 2) play('zap2', { ...p, gain: .03, wet: .1 }); if (wi === 5) play('zap1', { ...p, gain: .05, rate: .7, wet: .2 }); if (!pos && (wi === 0 || wi === 3 || wi === 4)) play('casing', { gain: .014, when: .34 + Math.random() * .1, wet: .1 }); if (!pos && wi === 1) play('casing', { gain: .025, rate: .55, when: .72, wet: .1 }); },
  reload(wi, dur, pos = null) { for (const [k, t] of RD[wi].list) play(k, { pos, ref: 2.5, gain: pos ? .5 : .42, when: t * dur, wet: .12 }); },
  draw(wi) { play('dry', { gain: .25, wet: .05 }); play('bolt', { gain: .28, when: .12, rate: [1.1, .9, .85, 1.2, .72, .82][wi], wet: .08 }); },
  /** 我打中別人：貼近準心的確認聲，用真實材質的聲音而不是提示音 */
  hit(kind, wi) { if (kind === 'none') play('hitShield', { gain: .22, rate: .6, wet: .05 }); else play({ head: 'hitHelm', shield: 'hitShield', body: 'hitBody' }[kind], { gain: { head: .55, shield: .34, body: .42 }[kind] * (wi === 2 ? 1.3 : 1), wet: .05 }); },
  kill(head) { play(head ? 'hitHelm' : 'hitBody', { gain: .6, rate: .8, wet: .12 }); play('down', { gain: .55, when: .06, wet: .15 }); }, hurt() { play('hurt', { gain: .75, wet: .05 }); },
  impact(kind, pos) { play(kind === 'metal' ? 'hitMetal' : 'hitWall', { pos, gain: .34, ref: 3, wet: .3 }); if (Math.random() < .14) play('ricochet', { pos, gain: .16, ref: 4, wet: .35 }); },
  step(sf, pos, run) { play({ wet: 'stepWet', dry: 'stepDry', metal: 'stepMetal', plate: 'stepPlate' }[sf], { pos, gain: pos ? .5 : run ? .2 : .13, ref: 2.6, rate: run ? 1.04 : .95, wet: inside ? .3 : .1 }); }, land(p) { play('land', { gain: .2 + .4 * p, wet: .15 }); },
  dash(pos = null) { play('dash', { pos, ref: 5, gain: pos ? .75 : .7, wet: .35 }); }, skill() { play('heal', { gain: .5, wet: .4 }); play('ui', { gain: .4 }); }, charge(pos) { play('charge', { pos, ref: 14, gain: .42, wet: .3 }); },
  pickup() { play('pickup', { gain: .5, wet: .08 }); }, ui() { play('ui', { gain: .3, wet: 0 }); }, comm() { play('comm', { gain: .09, wet: 0 }); }, empty() { play('dry', { gain: .4, wet: .05 }); },
  zap() { play('zap0', { gain: .5, wet: .3 }); play('zap1', { gain: .4, rate: .8, wet: .3 }); play('hurt', { gain: .4 }); }, plasma(pos) { play('bang', { pos, ref: 14, gain: .8, rate: .82, wet: .55 }); play('zap2', { pos, ref: 8, gain: .16, rate: .6, wet: .3 }); }, boom(pos) { play('bang', { pos, ref: 12, gain: .5, rate: .7, wet: .6 }); }, gust() { play('hiss', { gain: .5, rate: .45, wet: .4 }); play('dash', { gain: .3, rate: .4, wet: .5 }); },
  /** 持續的機關聲：電弧與列車 */
  hazard(h) { const n = performance.now(); if (h.near > .05 && n > (this.hz || 0)) { this.hz = n + 260 + Math.random() * 160; play('zap' + (Math.random() * 2 | 0), { gain: .16 * h.near, rate: .8, wet: .3 }); } if (h.train !== this.tr) { this.tr = h.train; if (h.train === .5) { play('charge', { gain: .5, rate: .5, wet: .6 }); play('ui', { gain: .6 }); } if (h.train === 1) { play('hiss', { gain: .9, rate: .55, wet: .5 }); play('bang', { gain: .3, rate: .45, wet: .6 }); } } },
  pin() { play('pin', { gain: .4, wet: .06 }); }, toss(pos = null) { play('toss', { pos, gain: .4, ref: 4, wet: .06 }); }, bounce(pos, v) { play('bounce', { pos, ref: 4, gain: Math.min(.6, v * .07), wet: .25 }); }, smoke(pos) { play('hiss', { pos, ref: 6, gain: .55, wet: .3 }); }, bang(pos) { play('bang', { pos, ref: 16, gain: 1, wet: .6 }); },
  /** 被閃到：耳朵悶住，加上慢慢退掉的耳鳴 */
  blind(t) { if (!ac) return; tin = Math.max(tin, t); const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.frequency.value = 6100; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.028 * Math.min(1, t / 2), n + .05); g.gain.exponentialRampToValueAtTime(.0001, n + t + .4); o.connect(g); g.connect(main); o.start(n); o.stop(n + t + .5); },
  state: () => ({ ac: ac?.state, wired, live, inside, raw: raw && Object.keys(raw).length }),
};
