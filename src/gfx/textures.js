// 寫實材質：執行時產生可無縫拼貼的顏色、法線、粗糙度貼圖，不需要下載圖片。
// 每種材質先算「高度」，再由高度推出法線；髒污、磨損、積水都會同時影響顏色和反光，看起來才像同一個表面。
import * as THREE from 'three';
import { decalAtlas, roomMat } from './kit.js';

let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sm = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, cl = v => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, v) => sm(cl((v - a) / (b - a)));
/** 可拼貼的多層雜訊 */
function fbm(N, freq, oct, gain = .5) {
  const out = new Float32Array(N * N); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const F = freq << o, L = new Float32Array(F * F).map(rand);
    for (let y = 0; y < N; y++) { const v = y / N * F, y0 = v | 0, ty = sm(v - y0), a = y0 % F * F, b = (y0 + 1) % F * F; for (let x = 0; x < N; x++) { const u = x / N * F, x0 = u | 0, tx = sm(u - x0), c = x0 % F, d = (x0 + 1) % F; out[y * N + x] += amp * mix(mix(L[a + c], L[a + d], tx), mix(L[b + c], L[b + d], tx), ty); } }
    tot += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
function bake(N, fn, bump, aniso) {
  const H = new Float32Array(N * N), C = new Uint8ClampedArray(N * N * 4), R = new Uint8ClampedArray(N * N * 4), NN = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, r = fn(x / N, y / N, i, x, y); H[i] = r.h; C[i * 4] = r.c[0] * 255; C[i * 4 + 1] = r.c[1] * 255; C[i * 4 + 2] = r.c[2] * 255; C[i * 4 + 3] = r.a != null ? 128 + 127 * r.a : 255; R[i * 4] = 255; R[i * 4 + 1] = cl(r.r) * 255; R[i * 4 + 2] = cl(r.m || 0) * 255; R[i * 4 + 3] = 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * bump * N / 256, dy = (H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]) * bump * N / 256, l = 1 / Math.hypot(dx, dy, 1); NN[i * 4] = (-dx * l * .5 + .5) * 255; NN[i * 4 + 1] = (dy * l * .5 + .5) * 255; NN[i * 4 + 2] = (l * .5 + .5) * 255; NN[i * 4 + 3] = 255; }
  const tex = (d, srgb) => { const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').putImageData(new ImageData(d, N, N), 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(C, true), normalMap: tex(NN), roughnessMap: tex(R) };
}
const gray = (v, t = [1, 1, 1]) => [cl(v * t[0]), cl(v * t[1]), cl(v * t[2])];

/** 回傳 { 名稱: { mat, tile } }；tile 是一張貼圖對應幾公尺 */
export function makeMaterials(mobile, aniso) {
  const N = mobile ? 256 : 512, out = {}; seed = 7;
  const A = fbm(N, 4, 6), Bn = fbm(N, 8, 5, .6), G = fbm(N, 64, 2, .7), L = fbm(N, 2, 3), F = new Float32Array(N * N).map(rand);
  const add = (name, tile, bump, fn, o = {}) => { const t = bake(N, fn, bump, aniso); const mat = new THREE.MeshStandardMaterial({ ...t, metalness: o.metal || 0, roughness: 1, vertexColors: true, envMapIntensity: o.env ?? 1 }); if (o.metalMap) { mat.metalnessMap = t.roughnessMap; mat.metalness = 1; } if (o.mask) mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'float tn=clamp((sampledDiffuseColor.a-.5)*2.,0.,1.);diffuseColor.rgb*=mix(vec3(min(1.,max(vColor.r,max(vColor.g,vColor.b))*1.4)),vColor,tn);diffuseColor.a=1.;'); }; mat.name = name; out[name] = { mat, tile }; };

  // 濕柏油：顆粒、裂縫、低處積水（平滑且深色）
  add('asphalt', 7, .7, (u, v, i) => { const crack = (1 - step(.0, .005, Math.abs(L[i] + (A[i] - .5) * .1 - .44))) * step(.4, .5, Bn[i]), wet = step(.50, .57, L[i] * .8 + A[i] * .2), patch = step(.612, .618, L[(i + N * 90 + 40) % (N * N)]), g = .165 + F[i] * .085 + (A[i] - .5) * .07 - patch * .045; return { h: (F[i] * .16 + A[i] * .05 - crack * .10 + patch * .04) * (1 - wet) + .07 * wet, c: gray(mix(g - crack * .07, .05, wet), [.97, 1, 1.05]), r: mix(.50 + F[i] * .22 - patch * .1, .035, wet) }; }, { env: 1.35 });
  // 人行道石板
  add('paving', 4, 5, (u, v, i) => { const gx = Math.abs((u * 4) % 1 - .5) * 2, gy = Math.abs((v * 4) % 1 - .5) * 2, j = step(.95, .985, Math.max(gx, gy)), id = ((u * 4 | 0) * 7 + (v * 4 | 0) * 13) % 5 / 5, wet = step(.49, .58, L[i] * .85 + A[i] * .15); return { h: (1 - j) * .6 + G[i] * .16 * (1 - wet), c: gray(mix(.25 + id * .06 + A[i] * .12 - j * .16, .10, wet * .75), [1, .99, .96]), r: mix(.66, .05, wet) }; }, { env: 1.35 });
  // 混凝土：模板接縫、固定孔、雨水垂流
  add('concrete', 4, 3.2, (u, v, i, x) => { const j = Math.max(step(.985, .997, Math.abs((u * 2) % 1 - .5) * 2), step(.985, .997, Math.abs((v * 2) % 1 - .5) * 2)), hx = (u * 4) % 1 - .5, hy = (v * 4) % 1 - .5, hole = 1 - step(.03, .045, Math.hypot(hx, hy)), st = step(.5, .85, Bn[(3 * N + x) % (N * N)]) * (1 - v) * .5; return { h: .5 + A[i] * .22 + G[i] * .1 - j * .3 - hole * .5, c: gray(.42 + (A[i] - .5) * .22 + (G[i] - .5) * .08 - j * .15 - hole * .22 - st * .14, [1, .985, .95]), r: .78 - st * .25 + G[i] * .1 }; });
  // 磚牆：錯縫、每塊磚顏色不同
  add('brick', 2.4, 6, (u, v, i) => { const ry = v * 24, row = ry | 0, bx = u * 8 + (row % 2) * .5, bi = (bx | 0) % 8, fx = Math.abs(bx % 1 - .5) * 2, fy = Math.abs(ry % 1 - .5) * 2, m = Math.max(step(.9, .97, fx), step(.76, .92, fy)), id = Math.sin(row * 12.99 + bi * 78.23) * 43758.5, t = id - Math.floor(id), dirt = L[i]; return { h: (1 - m) * (.65 + t * .12) + G[i] * .18 + A[i] * .08, c: m > .5 ? gray(.23 + A[i] * .1 - dirt * .06, [1, .97, .93]) : (q => [cl(q * (.98 + t * .1)), cl(q * (.58 + t * .16 + dirt * .06)), cl(q * (.47 + t * .16 + dirt * .08))])((t > .9 ? .17 : .27) + t * .09 - dirt * .10 + G[i] * .05 + step(.6, .8, Bn[i]) * .06), r: .82 - (1 - m) * .14 * t }; });
  // 舊灰泥：大片斑駁，剝落處露出底層
  add('plaster', 5, 4, (u, v, i) => { const peel = step(.6, .66, A[i] * .6 + Bn[i] * .4), d = L[i] * .16 + (1 - v) * .05; return { h: (1 - peel) * .35 + G[i] * .1 + A[i] * .12, c: peel > .5 ? gray(.34 + G[i] * .1, [1, .92, .84]) : [cl(.47 - d + G[i] * .04), cl(.49 - d + G[i] * .04), cl(.47 - d)], r: .84 }; });
  // 金屬外牆板：接縫、鉚釘、細刮痕
  add('panel', 3, 4, (u, v, i) => { const gx = Math.abs((u * 2) % 1 - .5) * 2, gy = Math.abs(v % 1 - .5) * 2, j = Math.max(step(.97, .99, gx), step(.985, .995, gy)), rx = (u * 2) % 1, ry = (v * 8) % 1, riv = (rx < .06 || rx > .94) ? 1 - step(.12, .2, Math.hypot((rx < .5 ? rx - .035 : rx - .965) * 7, ry - .5)) : 0, id = (u * 2 | 0) * .04; return { h: .5 - j * .5 + riv * .25 + A[i] * .05, c: gray(.33 + id + (A[i] - .5) * .1 - j * .2 - step(.55, .8, Bn[i]) * .06, [.94, 1, 1.07]), r: .42 + A[i] * .22 + j * .3, m: .75 - step(.58, .75, Bn[i]) * .5 }; }, { metalMap: true });
  // 防滑鋼板
  add('metal', 1.6, 5, (u, v, i) => { const a = (u * 10) % 1 - .5, b = (v * 10) % 1 - .5, o = ((u * 10 | 0) + (v * 10 | 0)) % 2, p = o ? a + b : a - b, q = o ? a - b : a + b, d = (1 - step(.08, .15, Math.abs(p))) * (1 - step(.4, .55, Math.abs(q))), rust = step(.58, .72, A[i] * .6 + Bn[i] * .4); return { h: .3 + d * .5 + G[i] * .06, c: rust > .5 ? [cl(.3 + G[i] * .1), .16, .09] : gray(.3 + d * .13 + A[i] * .08, [.97, 1, 1.03]), r: mix(.38 + A[i] * .2 - d * .12, .9, rust), m: mix(.85, .15, rust) }; }, { metalMap: true });
  // 貨櫃浪板（顏色由頂點色決定，邊緣露出鏽）
  add('corr', 2.4, 7, (u, v, i) => { const s = Math.sin(u * Math.PI * 2 * 9), w = cl(s * 1.6 * .5 + .5), rust = step(.62, .7, A[i] * .55 + Bn[i] * .45); return { h: w * .7, a: 1 - rust, c: rust > .5 ? [.30 + G[i] * .12, .15 + G[i] * .05, .085] : gray(.78 + (A[i] - .5) * .2 - step(.5, .8, L[i]) * .1), r: mix(.48 + A[i] * .2, .92, rust), m: .25 * (1 - rust) }; }, { metalMap: true, mask: 1 });
  // 舊漆鋼板：零件共用。顏色由頂點決定，刮痕露出鋼、邊角有鏽
  add('coat', 2.2, 1.6, (u, v, i) => { const rust = step(.635, .69, A[i] * .6 + Bn[i] * .4), scr = step(.93, .97, G[(i * 7) % (N * N)]) * step(.5, .6, A[i]), d = step(.45, .8, L[i]); return { h: .4 + A[i] * .1 - rust * .22 - scr * .1, a: 1 - Math.max(rust, scr * .8), c: rust > .5 ? [.29 + G[i] * .12, .15 + G[i] * .05, .085] : scr > .5 ? gray(.55) : gray(.88 - d * .16 + (Bn[i] - .5) * .1), r: mix(.40 + A[i] * .22, .9, rust), m: rust > .5 ? 0 : scr > .5 ? .8 : .28 }; }, { metalMap: true, mask: 1 });
  // 裸鋼與深色塑膠
  add('steel', 1.4, 1.2, (u, v, i) => ({ h: G[i] * .1 + A[i] * .1, c: gray(.86 + (A[i] - .5) * .24 - step(.6, .8, Bn[i]) * .2), r: .32 + A[i] * .28 + step(.6, .8, Bn[i]) * .2, m: .82 }), { metalMap: true });
  add('plain', 1.6, 1.4, (u, v, i) => ({ h: G[i] * .16 + A[i] * .1, c: gray(.92 + (A[i] - .5) * .2 - step(.5, .85, L[i]) * .14), r: .62 + G[i] * .2 }));
  // 倉庫環氧樹脂地坪：伸縮縫、輪胎痕、油漬
  add('floor', 5, 2.4, (u, v, i) => { const e = Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 2, j = step(.988, .996, e), oil = step(.56, .66, L[i] * .6 + Bn[i] * .4), pit = step(.66, .72, Bn[i]); return { h: .4 + F[i] * .03 - j * .4 - pit * .12, c: gray(.30 + (A[i] - .5) * .16 + F[i] * .03 - j * .16 - oil * .10 - pit * .05, [.97, 1, 1]), r: mix(.36 + A[i] * .25, .16, oil) + pit * .3 }; }, { env: 1.1 });
  // 烤漆（車身、配電箱）
  add('paint', 3, 1, (u, v, i) => ({ h: A[i] * .06, c: gray(.86 - step(.6, .8, Bn[i]) * .12), r: .2 + A[i] * .16 + step(.62, .75, Bn[i]) * .3, m: .35 }), { metalMap: true, env: 1.4 });
  // 乾淨的材質：沙灘、拋光地磚、白色牆板（研究站、總部、格網用）
  add('sand', 6, 2.6, (u, v, i) => { const w = Math.sin((v * 22 + (A[i] - .5) * 5 + (L[i] - .5) * 6) * Math.PI * 2) * .5 + .5; return { h: w * .22 + G[i] * .14 + A[i] * .3, c: gray(.80 + w * .06 + (A[i] - .5) * .12 + (F[i] - .5) * .06, [1, .985, .95]), r: .93 }; });
  add('tile', 4, 1.6, (u, v, i) => { const gx = Math.abs((u * 2) % 1 - .5) * 2, gy = Math.abs((v * 2) % 1 - .5) * 2, j = step(.982, .994, Math.max(gx, gy)), id = ((u * 2 | 0) + (v * 2 | 0) * 2) * .012, ve = 1 - step(.0, .02, Math.abs(A[i] * .6 + L[i] * .4 - .5)); return { h: .5 - j * .4, c: gray(.54 + id - j * .26 - ve * .07 + (Bn[i] - .5) * .05, [1, 1, 1]), r: .26 + Bn[i] * .16 + j * .5 }; }, { env: 1.2 });
  add('white', 4, 1.4, (u, v, i) => { const gx = Math.abs((u * 2) % 1 - .5) * 2, gy = Math.abs(v % 1 - .5) * 2, j = Math.max(step(.988, .996, gx), step(.992, .998, gy)); return { h: .5 - j * .4 + G[i] * .03, c: gray(.72 - j * .3 + (L[i] - .5) * .08, [1, 1, 1]), r: .46 + G[i] * .08 }; });
  // 木板
  add('wood', 2, 4, (u, v, i, x, y) => { const pl = v * 8, j = step(.93, .98, Math.abs(pl % 1 - .5) * 2), id = Math.sin((pl | 0) * 91.7) * .5 + .5, gr = A[((y * 5) % N) * N + (x >> 2)] * .6 + G[i] * .2; return { h: .5 - j * .5 + gr * .2, c: [cl(.34 + id * .09 - gr * .14 - j * .2), cl(.23 + id * .06 - gr * .1 - j * .14), cl(.15 + id * .04 - gr * .06 - j * .1)], r: .74 - gr * .1 }; });
  const flat = (o, tile = 1) => ({ mat: new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), tile });
  out.glass = flat({ roughness: .06, metalness: .25, envMapIntensity: 2.1 }); out.cloth = flat({ roughness: .92, side: THREE.DoubleSide }); out.neon = { mat: new THREE.MeshBasicMaterial({ vertexColors: true }), tile: 1 };
  const at = decalAtlas(), dm = { vertexColors: true, map: at, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }; out.decal = { mat: new THREE.MeshStandardMaterial({ ...dm, roughness: .6 }), tile: 1 }; out.lit = { mat: new THREE.MeshBasicMaterial({ vertexColors: true, map: at }), tile: 1 }; out.glow = { mat: new THREE.MeshBasicMaterial({ ...dm, blending: THREE.AdditiveBlending }), tile: 1 }; out.room = { mat: roomMat(), tile: 1 };
  out.rail = { mat: new THREE.MeshStandardMaterial({ color: 0x8a939c, metalness: .7, roughness: .4, vertexColors: true }), tile: 1 };
  return out;
}
/** 招牌用的小貼圖 */
export function signTex(t, s, col, w, h) {
  const c = document.createElement('canvas'), W = 768, H = Math.round(W * h / w); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#0b0f14'; g.fillRect(0, 0, W, H); const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, col + '30'); l.addColorStop(1, col + '0a'); g.fillStyle = l; g.fillRect(0, 0, W, H);
  g.strokeStyle = col; g.lineWidth = 5; g.strokeRect(10, 10, W - 20, H - 20); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = col; g.shadowBlur = Math.min(26, H * .11);
  g.font = `900 ${H * .46 | 0}px "Noto Sans TC","Microsoft JhengHei",sans-serif`; g.fillText(t, W / 2, H * .43, W - 60); g.fillText(t, W / 2, H * .43, W - 60); g.shadowBlur = 8; g.fillStyle = col; g.font = `700 ${H * .15 | 0}px "Chakra Petch",sans-serif`; g.fillText(s, W / 2, H * .82, W - 60);
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}
export function radial(inner = 'rgba(255,255,255,1)', n = 128) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, inner); r.addColorStop(.4, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); return new THREE.CanvasTexture(c); }
