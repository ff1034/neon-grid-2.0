// 擬真音效的「樣本」：純數學算出波形，不需要音檔，也不碰瀏覽器功能（Node 可以直接跑來分析）。
// 槍聲照真實錄音的組成分層：彈頭音爆 → 膛口爆風 → 胸口感的低頻 → 槍機金屬聲 → 建築物回音與餘響。
export const SR = 44100;
let sd = 1; const seed = s => { sd = (s * 48271 + 11) % 2147483647 || 1; }, rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, wn = () => rnd() * 2 - 1, TAU = Math.PI * 2;
const buf = d => new Float32Array(Math.ceil(d * SR));
/** 狀態變數濾波器：可以逐樣本改截止頻率。t：0 低通、1 帶通、2 高通 */
function svf(x, f, q, t = 0) { const y = new Float32Array(x.length); let a = 0, b = 0; const fn = typeof f === 'function'; let g = Math.tan(Math.PI * Math.min(.45, (fn ? f(0) : f) / SR)); const k = 1 / q; for (let i = 0; i < x.length; i++) { if (fn && i % 16 === 0) g = Math.tan(Math.PI * Math.min(.45, f(i / SR) / SR)); const a1 = 1 / (1 + g * (g + k)), v1 = a1 * (a + g * (x[i] - b)), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; y[i] = t === 0 ? v2 : t === 1 ? v1 * k : x[i] - k * v1 - v2; } return y; }
const noise = d => { const x = buf(d); for (let i = 0; i < x.length; i++) x[i] = wn(); return x; };
const env = (x, f) => { for (let i = 0; i < x.length; i++) x[i] *= f(i / SR); return x; };
const add = (o, x, at = 0, g = 1) => { const s = at * SR | 0; for (let i = 0; i < x.length && s + i < o.length; i++) o[s + i] += x[i] * g; return o; };
const drive = (x, k) => { const n = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / n; return x; };
export function norm(ch, p = .95) { let m = 1e-9; for (const x of ch) for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i])); for (const x of ch) { const n = x.length, f = Math.min(n, 900); for (let i = 0; i < n; i++) x[i] *= p / m * (n - i < f ? (n - i) / f : 1); } return ch; }
/** 敲擊金屬：好幾個不成整數倍的共振同時響、各自衰減，前面有一下接觸雜音 */
function clank(d, base, decay, { ratios = [1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.4], click = .6, bright = 1 } = {}) {
  const x = buf(d), m = ratios.map((r, i) => [base * r * (1 + wn() * .02), rnd() * TAU, decay / (1 + i * .45), Math.pow(.72, i) * bright ** i * (.7 + rnd() * .5)]); for (let i = 0; i < x.length; i++) { const t = i / SR; let v = 0; for (const [f, p, k, a] of m) v += Math.sin(TAU * f * t + p) * Math.exp(-t / k) * a; x[i] = v * Math.min(1, t * 3500); }
  add(x, env(svf(noise(.02), 2600, .7, 2), t => Math.exp(-t / .0025)), 0, click * 2); return x;
}
/** 悶的碰撞：塑膠彈匣、布料、鞋底 */
function thud(d, f, decay, grit = .5, gf = 900) { const x = buf(d); let ph = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; ph += TAU * f * (1 + .7 * Math.exp(-t / .012)) / SR; x[i] = Math.sin(ph) * Math.exp(-t / decay) * Math.min(1, t * 1500); } return add(x, env(svf(noise(d), gf, .8), t => Math.exp(-t / (decay * .6)) * Math.min(1, t * 2500)), 0, grit * 2); }

// 槍聲刻意不用任何固定音高的共振，也不複製同一段波形當回音：這兩樣會讓人聽成敲鐵板。
// 各頻段用各自的雜訊、各自衰減：高頻幾毫秒就沒了，中低頻留得久，才有「爆炸推開空氣」的厚度。
const GUN = [
  // [頻段中心, Q, 音量, 衰減秒]
  { d: 1.3, crack: .55, bands: [[5200, .5, .55, .005], [2300, .55, .80, .013], [1050, .6, 1.6, .030], [480, .6, 3.3, .050], [230, .65, 4.6, .070]], hi: 145, lo: 52, thump: .42, thumpT: .070, tail: .30, tailT: .24, tf: 1500, drive: 1.9, mech: [[.045, .05], [.078, .035]] },
  { d: 1.9, crack: .35, bands: [[4200, .5, .45, .008], [1900, .55, .85, .022], [850, .6, 1.9, .046], [400, .6, 4.0, .080], [200, .65, 5.6, .105]], hi: 120, lo: 40, thump: .55, thumpT: .125, tail: .42, tailT: .38, tf: 1200, drive: 2.3, mech: [[.34, .06], [.53, .07]] },
  { d: 2.9, crack: .85, bands: [[5800, .5, .70, .007], [2500, .55, .95, .018], [950, .6, 1.9, .048], [420, .6, 3.9, .090], [205, .65, 5.4, .130]], hi: 130, lo: 36, thump: .52, thumpT: .16, tail: .50, tailT: .70, tf: 1350, drive: 2.3, mech: [[.64, .045], [.94, .05]] },
  { d: .9, crack: .45, bands: [[5400, .5, .50, .004], [2500, .55, .80, .010], [1150, .6, 1.6, .022], [540, .6, 3.0, .036], [260, .65, 3.8, .050]], hi: 160, lo: 62, thump: .34, thumpT: .050, tail: .22, tailT: .18, tf: 1500, drive: 1.8, mech: [[.034, .05], [.056, .035]] },
  { d: 1.6, crack: .50, bands: [[4600, .5, .48, .006], [2000, .55, .82, .017], [900, .6, 1.8, .040], [420, .6, 3.8, .068], [205, .65, 5.4, .095]], hi: 128, lo: 44, thump: .52, thumpT: .095, tail: .34, tailT: .30, tf: 1300, drive: 2.2, mech: [[.040, .07], [.072, .05]] },
  { d: 1.7, crack: .18, bands: [[2600, .5, .22, .010], [1200, .55, .70, .030], [560, .6, 2.6, .060], [300, .6, 4.6, .095], [150, .65, 6.0, .130]], hi: 105, lo: 38, thump: .70, thumpT: .15, tail: .34, tailT: .34, tf: 900, drive: 1.9, mech: [[.22, .06], [.40, .06]] },
];
/** 風格：0 厚實（預設）、1 乾脆、2 沉重 */
const STYLE = [{ hi: 1, low: 1, len: 1, tail: 1, lp: 6500 }, { hi: 1.35, low: .8, len: .7, tail: .6, lp: 14000 }, { hi: .6, low: 1.3, len: 1.3, tail: 1.25, lp: 2400 }];
/** 回傳 [左, 右] */
export function gunshot(wi, v = 0, style = 0) {
  const G = GUN[wi], T = STYLE[style] || STYLE[0]; seed(wi * 97 + v * 13 + 5); const j = 1 + wn() * .06, dry = buf(G.d);
  // 壓力波前緣：一個圓潤的正負脈衝，不是尖銳的喀
  const nw = buf(.0032); for (let i = 0; i < nw.length; i++) { const u = i / nw.length; nw[i] = Math.sin(u * TAU) * (1 - u); } add(dry, nw, 0, G.crack * 2 * T.hi);
  for (const [f, q, g, k] of G.bands) { const top = f > 1500 ? T.hi : f < 600 ? T.low : 1, kk = k * T.len * (1 + wn() * .08); add(dry, env(svf(noise(Math.min(G.d, kk * 9)), f * j, q, 1), t => Math.min(1, t * 1800) * (Math.exp(-t / kk) + .12 * Math.exp(-t / (kk * 2.6)))), .0006, g * top * 1.5); }
  { const x = buf(.9); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; p += TAU * (G.lo + (G.hi * j - G.lo) * Math.exp(-t / .022)) / SR; x[i] = Math.sin(p) * Math.exp(-t / (G.thumpT * T.len)) * Math.min(1, t * 700); } add(dry, x, .001, G.thump * T.low); }
  drive(dry, G.drive); const out = svf(dry, T.lp, .6), L = Float32Array.from(out), R = Float32Array.from(out);
  // 回音：每一次反射都是新的雜訊，起音圓、越晚越暗，左右各自不同
  for (const o of [L, R]) {
    let at = .030 + rnd() * .012; for (let k = 0; k < 4; k++) { const w = .018 + k * .010; add(o, env(svf(noise(w * 7), 1000 - k * 170, .55), t => Math.min(1, t / (w * .5)) * Math.exp(-t / w)), at, G.tail * T.tail * .9 * Math.pow(.68, k)); at += .034 + rnd() * .055; }
    add(o, env(svf(noise(G.d), t => 260 + G.tf * Math.exp(-t / (G.tailT * .5)), .55), t => Math.min(1, t / .045) * Math.exp(-t / (G.tailT * T.len))), .012, G.tail * T.tail * 1.25);
  }
  // 槍機：悶的機件碰撞，只有一點點
  for (const [at, g] of G.mech) { const m = env(svf(noise(.05), 1100 * j, .7, 1), t => Math.min(1, t * 1500) * Math.exp(-t / .007)); add(L, m, at, g * 1.6); add(R, m, at + .0004, g * 1.6); }
  return norm([L, R]);
}
/** 電容放電的底色：很小聲地疊在槍聲後面，保留能量武器的味道 */
export function zap(wi) { seed(wi + 400); const d = [.10, .22, .5][wi], x = noise(d); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= (rnd() < .12 + .3 * Math.exp(-t / .03) ? 1 : .12); } return norm([env(svf(x, t => 5200 - 2600 * t / d, 2.2, 1), t => Math.exp(-t / (d * .32)))]); }

/** 踩在大片鋼板上：板子悶悶地震一下，沒有音高 */
const panel = (x, at, g, k) => { for (const [f, q, a, m] of [[165, 1.1, 1, 1], [340, 1.3, .8, .8], [690, 1.2, .42, .5], [1350, 1, .2, .28]]) add(x, env(svf(noise(k * 7), f * (.86 + rnd() * .28), q, 1), t => Math.min(1, t * 900) * Math.exp(-t / (k * m))), at, g * a * 1.6); };
const mono = (d, f) => { const x = buf(d); f(x); return norm([x]); };
/** 其他聲音；v 是同一種聲音的第幾個變化 */
export const SOUNDS = {
  magOut: v => mono(.24, x => { seed(20 + v); add(x, clank(.1, 1650, .008, { click: 1 }), 0, .7); add(x, env(svf(noise(.12), 2200, 1.2, 1), t => Math.min(1, t * 60) * Math.exp(-t / .04)), .02, .5); add(x, thud(.12, 210, .02, .8, 1300), .075, .5); }),
  magIn: v => mono(.26, x => { seed(30 + v); add(x, env(svf(noise(.07), 1900, 1.1, 1), t => t * 14), 0, .35); add(x, thud(.16, 165, .026, 1, 1500), .062, 1); add(x, clank(.12, 1250, .011, { click: 1.2 }), .066, .75); }),
  bolt: v => mono(.36, x => { seed(40 + v); add(x, clank(.1, 1500, .012, { click: 1 }), 0, .6); add(x, env(svf(noise(.1), 3000, 1.4, 1), t => Math.exp(-t / .05)), .012, .4); add(x, clank(.2, 1080, .02, { click: 1.5, bright: 1.1 }), .125, 1); add(x, thud(.12, 190, .02, .6, 1500), .127, .7); }),
  shell: v => mono(.3, x => { seed(50 + v); add(x, clank(.12, 1400, .008, { click: 1 }), 0, .6); add(x, thud(.1, 240, .018, .7, 1800), .03, .8); }),
  dry: v => mono(.08, x => { seed(60 + v); add(x, clank(.07, 2300, .006, { click: 1.2 })); }),
  casing: v => mono(.7, x => { seed(70 + v); let t = 0, g = 1; for (let k = 0; k < 6; k++) { add(x, clank(.16, 4100 + rnd() * 1500, .028, { ratios: [1, 1.52, 2.31], click: .15 }), t, g); t += .15 * Math.pow(.66, k) + rnd() * .02; g *= .55; } }),
  stepWet: v => mono(.3, x => { seed(80 + v); add(x, thud(.12, 82 + v * 6, .024, 2.2, 900), 0, .6); add(x, env(svf(noise(.2), 2400 + rnd() * 900, .8, 1), t => Math.min(1, t * 90) * Math.exp(-t / .045) * (.5 + .5 * rnd())), .008, .55); add(x, thud(.08, 130, .014, .7, 1400), .075, .35); }),
  stepDry: v => mono(.2, x => { seed(90 + v); add(x, thud(.12, 95 + v * 7, .02, 2.6, 1100), 0, .8); add(x, env(svf(noise(.1), 3300, .7, 1), t => Math.exp(-t / .016)), .004, .3); add(x, thud(.07, 150, .012, .8, 1900), .06, .4); }),
  // 鐵板腳步不用固定音高的共振（會變成敲鐵琴）：每個頻段都是很快就悶掉的雜訊，頻率每一步都不同
  stepMetal: v => mono(.34, x => { seed(100 + v * 7); add(x, thud(.12, 92, .022, 1.8, 1000), 0, .8); panel(x, 0, 1, .034); add(x, thud(.08, 128, .013, .8, 1400), .072, .35); panel(x, .072, .4, .024); add(x, env(svf(noise(.08), 2300 + rnd() * 700, .7, 1), t => Math.min(1, t * 200) * Math.exp(-t / .012) * (rnd() < .4 ? 1 : .3)), .012, .22); }),
  stepPlate: v => mono(.24, x => { seed(104 + v * 7); add(x, thud(.12, 88, .022, 2.4, 1050), 0, .9); panel(x, 0, .42, .020); add(x, env(svf(noise(.08), 2700, .7, 1), t => Math.exp(-t / .012)), .003, .22); add(x, thud(.07, 140, .012, .8, 1700), .066, .38); }),
  land: v => mono(.4, x => { seed(110 + v); add(x, thud(.3, 70, .055, 2.4, 900)); add(x, thud(.1, 140, .02, 1, 2200), .03, .5); }),
  hitWall: v => mono(.32, x => { seed(120 + v); add(x, env(svf(noise(.06), 2700, .7, 2), t => Math.exp(-t / .006)), 0, 1.4); add(x, thud(.1, 260, .012, 1, 2600), 0, .8); add(x, env(svf(noise(.3), 2100, .8, 1), t => Math.min(1, t * 40) * Math.exp(-t / .06) * (rnd() < .3 ? 1 : .15)), .02, .7); }),
  hitMetal: v => mono(.6, x => { seed(130 + v); add(x, clank(.3, 430 + v * 90, .022, { click: .8, bright: .8 }), 0, .45); add(x, thud(.12, 190, .02, 1.6, 1500), 0, 1); }),
  ricochet: v => mono(.6, x => { seed(140 + v); let p = 0; const f0 = 3400 + rnd() * 1500; for (let i = 0; i < x.length; i++) { const t = i / SR; p += TAU * (900 + f0 * Math.exp(-t / .17) + Math.sin(t * 160) * 60) / SR; x[i] = (Math.sin(p) + .4 * Math.sin(p * 2.02) + wn() * .22) * Math.min(1, t * 90) * Math.exp(-t / .13); } }),
  hitBody: v => mono(.2, x => { seed(150 + v); add(x, thud(.16, 125, .028, 3.4, 1300)); add(x, clank(.05, 1700, .006, { click: 1.4 }), .001, .35); }),
  hitHelm: v => mono(.35, x => { seed(160 + v); add(x, clank(.3, 1580 + v * 120, .04, { click: 2, bright: 1.08 })); add(x, thud(.1, 170, .018, 1, 1800), 0, .9); }),
  hitShield: v => mono(.26, x => { seed(170 + v); add(x, env(svf(noise(.24), t => 5200 * Math.exp(-t / .1) + 500, 3, 1), t => Math.exp(-t / .05) * (rnd() < .4 ? 1 : .3)), 0, 2); add(x, thud(.12, 150, .02, .5, 900), 0, .6); }),
  down: () => mono(.5, x => { seed(180); add(x, thud(.3, 80, .05, 2.6, 900)); add(x, clank(.2, 620, .03, { click: .8 }), .09, .3); add(x, thud(.2, 98, .04, 1, 1000), .17, .6); }),
  hurt: v => mono(.3, x => { seed(190 + v); add(x, thud(.26, 78, .05, 3.4, 1000)); add(x, env(svf(noise(.1), 1500, .9, 1), t => Math.exp(-t / .02)), 0, .8); }),
  // 小物件
  pickup: () => mono(.34, x => { seed(200); add(x, env(svf(noise(.14), 2600, 1.2, 1), t => Math.min(1, t * 25) * Math.exp(-t / .05)), 0, .5); add(x, thud(.1, 200, .018, .9, 1700), .1, .8); add(x, clank(.12, 1900, .012, { click: .8 }), .19, .6); }),
  ui: () => mono(.07, x => { seed(210); add(x, thud(.06, 420, .009, .5, 3000)); }),
  comm: () => mono(.16, x => { seed(215); add(x, env(svf(noise(.14), 1900, 1.6, 1), t => (t < .012 || t > .1 ? 1 : .22) * Math.exp(-t / .12))); }),
  pin: () => mono(.4, x => { seed(220); add(x, clank(.2, 3300, .03, { ratios: [1, 1.41, 2.2, 3.1], click: .8 }), 0, .8); add(x, clank(.2, 2200, .02, { click: 1 }), .15, .7); }),
  toss: () => mono(.35, x => { seed(230); add(x, env(svf(noise(.34), t => 500 + 1500 * Math.sin(Math.min(1, t / .3) * Math.PI), 1.3, 1), t => Math.sin(Math.min(1, t / .34) * Math.PI) ** 2)); }),
  bounce: v => mono(.25, x => { seed(240 + v); add(x, clank(.22, 1150 + v * 140, .022, { click: 1.4 })); add(x, thud(.09, 240, .014, .9, 1800), 0, .7); }),
  bang: () => { seed(250); const L = buf(1.9), n = buf(1.9); add(n, env(noise(.05), t => Math.exp(-t / .004)), 0, 2.4); add(n, env(svf(noise(.5), t => 700 + 11000 * Math.exp(-t / .03), .7), t => Math.exp(-t / .07)), 0, 2.4); add(n, thud(.4, 66, .07, .4, 400), 0, .5); drive(n, 4); add(L, n); const R = Float32Array.from(L), s = svf(n, 1300, .6); for (let k = 0; k < 10; k++) { const a = .02 + k * .026 * (1 + rnd()); add(L, s, a, .3 * Math.exp(-a / .14)); add(R, s, a + .007, .3 * Math.exp(-a / .14)); } for (const o of [L, R]) add(o, env(svf(noise(1.8), t => 300 + 1800 * Math.exp(-t / .3), .6), t => Math.exp(-t / .4)), .01, .5); return norm([L, R]); },
  hiss: () => mono(4.2, x => { seed(260); add(x, thud(.2, 120, .04, 1, 1500), 0, 1.2); add(x, env(svf(noise(4.2), t => 5200 - 900 * t, .8, 1), t => Math.min(1, t * 9) * Math.exp(-t / 1.5) * (.85 + .15 * Math.sin(t * 37))), .02, .75); add(x, env(svf(noise(4.2), 600, .7), t => Math.min(1, t * 5) * Math.exp(-t / 1.1)), .02, .7); }),
  // 相位衝刺：空氣被撕開 → 低頻真空 → 重新出現時一記悶擊加電弧
  dash: () => { seed(270); const mk = s => { seed(270 + s); const x = buf(1.05); add(x, env(svf(noise(.5), t => 350 + 5200 * Math.exp(-(((t - .10) / .07) ** 2)), 1.5, 1), t => Math.min(1, t * 30) * Math.exp(-t / .13)), 0, 2); let p = 0; const s1 = buf(.7); for (let i = 0; i < s1.length; i++) { const t = i / SR; p += TAU * (34 + 95 * Math.exp(-t / .09)) / SR; s1[i] = Math.sin(p) * Math.min(1, t * 60) * Math.exp(-t / .16); } add(x, s1, 0, .55); const z = noise(.35); for (let i = 0; i < z.length; i++) if (rnd() > .16) z[i] *= .08; add(x, env(svf(z, 4300, 1.4, 1), t => Math.exp(-t / .09)), .15, 1.5); add(x, thud(.3, 78, .05, .9, 900), .165, 1); return drive(x, 1.6); }; return norm([mk(0), mk(1)]); },
  charge: () => mono(1.05, x => { seed(280); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR, k = t / 1.05; p += TAU * (210 + 620 * k * k) / SR; x[i] = (Math.sin(p) * .5 + Math.sin(p * 2.003) * .3 + Math.sin(p * 3.01) * .16) * k * (.75 + .25 * Math.sin(t * 70)) + wn() * .05 * k; } }),
  heal: () => mono(1.2, x => { seed(290); add(x, env(svf(noise(1.2), t => 500 + 1100 * t, 2.5, 1), t => Math.sin(Math.min(1, t / 1.2) * Math.PI)), 0, 1); add(x, thud(.4, 90, .1, .2, 500), 0, .6); }),
};
/** 可無縫循環的環境聲：把尾端疊回開頭 */
function loop(d, x) { const f = .5 * SR | 0, n = d * SR | 0, o = x.slice(0, n); for (let i = 0; i < f; i++) { const k = i / f; o[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k); } return o; }
export function rain(roof) {
  const ch = [0, 1].map(c => { seed(300 + c + roof * 7); const d = 5, x = buf(d + .5); if (roof) { add(x, svf(noise(d + .5), 520, .6), 0, .8); for (let k = 0; k < 900; k++) add(x, thud(.03, 320 + rnd() * 500, .006, .6, 1500), rnd() * (d + .4), .10 + rnd() * .14); } else { add(x, svf(svf(noise(d + .5), 1100, .6, 2), 7500, .6), 0, .42); add(x, svf(noise(d + .5), 380, .6), 0, .35); for (let k = 0; k < 1100; k++) add(x, env(svf(noise(.012), 2500 + rnd() * 4000, 3, 1), t => Math.exp(-t / .003)), rnd() * (d + .4), .3 + rnd() * .9); } return loop(d, x); }); return norm(ch, .8).map(x => { for (let i = 0; i < 900; i++) x[x.length - 1 - i] *= 1; return x; });
}
export function city() { return norm([0, 1].map(c => { seed(320 + c); const x = svf(svf(noise(8.5), 95, .8), 32, .7, 2); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / SR; p += TAU * 50 / SR; x[i] = x[i] * (.75 + .25 * Math.sin(t * TAU / 4)) + Math.sin(p) * .006 + Math.sin(p * 2) * .008; } return loop(8, x); }), .7); }
/** 殘響：街道是稀疏的牆面反射，室內是又密又長的大空間 */
export function impulse(hall) { return norm([0, 1].map(c => { seed(340 + c + hall * 9); const d = hall ? 2.2 : 1.5, x = env(svf(noise(d), t => (hall ? 600 : 450) + 2600 * Math.exp(-t / .18), .6), t => Math.min(1, t / (hall ? .012 : .035)) * Math.exp(-t / (hall ? .42 : .27))); for (let k = 0; k < (hall ? 10 : 7); k++) { const w = .004 + rnd() * .006; add(x, env(svf(noise(w * 6), 1500, .55), t => Math.min(1, t / w) * Math.exp(-t / w)), .012 + rnd() * (hall ? .12 : .19), hall ? .5 : .7); } return x; }), .6); }
