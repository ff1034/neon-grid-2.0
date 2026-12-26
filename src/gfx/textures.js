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
  /** 打散重複感（大範圍明暗）＋近看的細紋。電腦版才開 */
  const rich = (s, fine) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat m8=textureLod(map,vMapUv,9.).g,mv=texture2D(map,vMapUv*.173+.37).g,mw=texture2D(map,vMapUv*.061+.11).g;diffuseColor.rgb*=clamp(1.+(mv-m8)*1.1+(mw-m8)*1.3,.72,1.25);').replace('#include <normal_fragment_maps>', !fine ? '#include <normal_fragment_maps>' : '#include <normal_fragment_maps>\nvec3 dn=texture2D(normalMap,vNormalMapUv*5.7).xyz*2.-1.;normal=normalize(normal+tbn*vec3(dn.xy*.13,0.));').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(mv-m8)*.5,.03,1.);'); };
  /** 不規則石粒：回傳 [到最近石頭中心的距離, 這顆石頭的亂數] */
  const cells = (u, v, n) => { const X = u * n, Y = v * n, i = X | 0, j = Y | 0; let d = 9, id = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const p = (i + a + n) % n, q = (j + b + n) % n, h = Math.sin(p * 127.1 + q * 311.7) * 43758.5, k = Math.sin(p * 269.5 + q * 183.3) * 43758.5, e = Math.hypot(i + a + .15 + .7 * (h - Math.floor(h)) - X, j + b + .15 + .7 * (k - Math.floor(k)) - Y); if (e < d) { d = e; id = h - Math.floor(h); } } return [d, id]; };
  const add = (name, tile, bump, fn, o = {}) => { let made = null; Object.defineProperty(out, name, { enumerable: true, configurable: true, get: () => made ||= make(name, tile, bump, fn, o) }); };   // 用到才產生，載入不會變慢
  const make = (name, tile, bump, fn, o) => { const t = bake(N, fn, bump, aniso); const mat = new THREE.MeshStandardMaterial({ ...t, metalness: o.metal || 0, roughness: 1, vertexColors: true, envMapIntensity: o.env ?? 1 }); if (o.metalMap) { mat.metalnessMap = t.roughnessMap; mat.metalness = 1; } mat.onBeforeCompile = s => { if (!mobile && !o.plain) rich(s, !o.nofine); if (o.mask) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'float tn=clamp((sampledDiffuseColor.a-.5)*2.,0.,1.);diffuseColor.rgb*=mix(vec3(min(1.,max(vColor.r,max(vColor.g,vColor.b))*1.4)),vColor,tn);diffuseColor.a=1.;'); }; mat.customProgramCacheKey = () => (o.mask ? 'm' : '') + (o.plain ? 'p' : '') + (o.nofine ? 'n' : ''); mat.name = name; return { mat, tile }; };

  // 濕柏油：顆粒、裂縫、低處積水（平滑且深色）
  add('asphalt', 7, .7, (u, v, i) => { const crack = (1 - step(.0, .005, Math.abs(L[i] + (A[i] - .5) * .1 - .44))) * step(.4, .5, Bn[i]), wet = step(.50, .57, L[i] * .8 + A[i] * .2), patch = step(.612, .618, L[(i + N * 90 + 40) % (N * N)]), g = .165 + F[i] * .085 + (A[i] - .5) * .07 - patch * .045; return { h: (F[i] * .16 + A[i] * .05 - crack * .10 + patch * .04) * (1 - wet) + .07 * wet, c: gray(mix(g - crack * .07, .05, wet), [.97, 1, 1.05]), r: mix(.50 + F[i] * .22 - patch * .1, .035, wet) }; }, { env: 1.35 });
  // 人行道石板
  add('paving', 4, 5, (u, v, i) => { const gx = Math.abs((u * 4) % 1 - .5) * 2, gy = Math.abs((v * 4) % 1 - .5) * 2, j = step(.95, .985, Math.max(gx, gy)), id = ((u * 4 | 0) * 7 + (v * 4 | 0) * 13) % 5 / 5, wet = step(.49, .58, L[i] * .85 + A[i] * .15); return { h: (1 - j) * .6 + G[i] * .16 * (1 - wet), c: gray(mix(.25 + id * .06 + A[i] * .12 - j * .16, .10, wet * .75), [1, .99, .96]), r: mix(.66, .05, wet) }; }, { env: 1.35 });
  // 混凝土：模板接縫、固定孔、雨水垂流
  add('concrete', 4, 1.9, (u, v, i, x) => { const j = Math.max(step(.985, .997, Math.abs((u * 2) % 1 - .5) * 2), step(.985, .997, Math.abs((v * 2) % 1 - .5) * 2)), hx = (u * 4) % 1 - .5, hy = (v * 4) % 1 - .5, hole = 1 - step(.03, .045, Math.hypot(hx, hy)), st = step(.5, .85, Bn[(3 * N + x) % (N * N)]) * (1 - v) * .5; return { h: .5 + A[i] * .22 + G[i] * .1 - j * .3 - hole * .5, c: gray(.42 + (A[i] - .5) * .22 + (G[i] - .5) * .08 - j * .15 - hole * .22 - st * .14, [1, .985, .95]), r: .78 - st * .25 + G[i] * .1 }; });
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
  // 競技場：深色拋光拼板，接縫細、刮痕淡
  add('stage', 4, 1.2, (u, v, i, x, y) => { const gx = Math.abs((u * 2) % 1 - .5) * 2, gy = Math.abs((v * 2) % 1 - .5) * 2, j = step(.984, .994, Math.max(gx, gy)), scr = step(.95, .985, A[((y * 7 + x) % N) * N + (x * 3 % N)]), sm2 = step(.52, .7, L[i] * .6 + Bn[i] * .4); return { h: .5 - j * .5 + G[i] * .02, c: gray(.105 + (A[i] - .5) * .035 - j * .07 + scr * .03, [.94, .96, 1.1]), r: .24 + sm2 * .16 + scr * .2 + j * .4 }; }, { env: 1, nofine: 1 });
  // 後台：刷白的空心磚
  add('block', 3.2, 1.7, (u, v, i) => { const ry = v * 16, row = ry | 0, bx = u * 8 + (row % 2) * .5, fx = Math.abs(bx % 1 - .5) * 2, fy = Math.abs(ry % 1 - .5) * 2, m = Math.max(step(.94, .985, fx), step(.88, .96, fy)), sc = step(.66, .72, A[i] * .5 + Bn[i] * .5); return { h: (1 - m) * .5 + G[i] * .16 - sc * .1, c: gray(.52 + (A[i] - .5) * .09 - m * .1 - sc * .12, [1, .99, .95]), r: .62 + G[i] * .16 }; });
  // 烤漆（車身、配電箱）
  add('paint', 3, 1, (u, v, i) => ({ h: A[i] * .06, c: gray(.86 - step(.6, .8, Bn[i]) * .12), r: .2 + A[i] * .16 + step(.62, .75, Bn[i]) * .3, m: .35 }), { metalMap: true, env: 1.4 });
  // 乾淨的材質：沙灘、拋光地磚、白色牆板（研究站、總部、格網用）
  add('sand', 6, 2.6, (u, v, i) => { const w = Math.sin((v * 22 + (A[i] - .5) * 5 + (L[i] - .5) * 6) * Math.PI * 2) * .5 + .5; return { h: w * .22 + G[i] * .14 + A[i] * .3, c: gray(.80 + w * .06 + (A[i] - .5) * .12 + (F[i] - .5) * .06, [1, .985, .95]), r: .93 }; });
  add('tile', 4, 1.6, (u, v, i) => { const gx = Math.abs((u * 2) % 1 - .5) * 2, gy = Math.abs((v * 2) % 1 - .5) * 2, j = step(.982, .994, Math.max(gx, gy)), id = ((u * 2 | 0) + (v * 2 | 0) * 2) * .012, ve = 1 - step(.0, .02, Math.abs(A[i] * .6 + L[i] * .4 - .5)); return { h: .5 - j * .4, c: gray(.54 + id - j * .26 - ve * .07 + (Bn[i] - .5) * .05, [1, 1, 1]), r: .26 + Bn[i] * .16 + j * .5 }; }, { env: 1.2 });
  add('white', 4, 1.4, (u, v, i) => { const gx = Math.abs((u * 2) % 1 - .5) * 2, gy = Math.abs(v % 1 - .5) * 2, j = Math.max(step(.988, .996, gx), step(.992, .998, gy)); return { h: .5 - j * .4 + G[i] * .03, c: gray(.72 - j * .3 + (L[i] - .5) * .08, [1, 1, 1]), r: .46 + G[i] * .08 }; });
  // 地鐵釉面磚：錯縫、邊緣微凸、少數缺角、縫隙滲汙
  add('metro', 2.4, 5, (u, v, i) => { const ry = v * 16, row = ry | 0, bx = u * 8 + (row % 2) * .5, bi = (bx | 0) % 8, fx = Math.abs(bx % 1 - .5) * 2, fy = Math.abs(ry % 1 - .5) * 2, j = Math.max(step(.955, .985, fx), step(.9, .965, fy)), q = Math.sin(row * 12.99 + bi * 78.23) * 43758.5, t = q - Math.floor(q), gone = t > .982 ? 1 : 0, gr = step(.5, .72, A[i] * .5 + L[i] * .5); return { h: gone ? .1 + G[i] * .2 : (1 - j) * (.62 + .1 * (1 - fx * fx) + t * .06), c: gone ? gray(.24 + G[i] * .1, [1, .95, .88]) : gray(mix(.80 + (t - .5) * .10, .34, j) - gr * .16, [1, .985, .94]), r: gone ? .9 : mix(.13 + t * .1, .8, j) + gr * .25 }; }, { env: 1.3, nofine: 1 });
  // 磨石子：碎石粒、銅嵌條
  add('terrazzo', 3, 1, (u, v, i) => { const [d, id] = cells(u, v, 104), gx = Math.abs((u * 3) % 1 - .5) * 2, gy = Math.abs((v * 3) % 1 - .5) * 2, j = step(.985, .995, Math.max(gx, gy)), chip = 1 - step(.26, .36, d), b = .34 + (A[i] - .5) * .08, c = mix(b, [.50, .43, .24, .38][id * 4 | 0], chip * .7), dirt = step(.52, .75, L[i] * .6 + Bn[i] * .4) * .08; return { h: .5 - j * .2, c: j > .5 ? [.42, .33, .18] : [cl(c - dirt), cl(c * .985 - dirt), cl(c * .95 - dirt)], r: .2 + Bn[i] * .16 + dirt * 3, m: j * .7 }; }, { metalMap: true, env: 1.25 });
  // 碎石
  add('gravel', 1.6, 9, (u, v, i) => { const [d, id] = cells(u, v, 24), e = step(.62, .2, d); return { h: e * (.5 + id * .5) + G[i] * .08, c: gray((.16 + id * .30) * (.35 + .65 * e) + (G[i] - .5) * .06, [1, .97, .92]), r: .92 }; });
  // 環氧地坪漆：顏色由頂點決定，刮痕與磨損露出水泥
  add('epoxy', 6, 1.4, (u, v, i, x, y) => { const worn = step(.655, .70, A[i] * .55 + Bn[i] * .45), scr = step(.955, .985, A[((y * 9 + x) % N) * N + (x * 2 % N)]) * .5, d = step(.45, .8, L[i]), j = step(.994, .998, Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 2); return { h: .5 - worn * .16 + G[i] * .04 - j * .4, a: 1 - Math.max(worn, scr), c: worn > .5 ? gray(.27 + G[i] * .1, [.97, 1, 1]) : gray(.86 - d * .2 + (Bn[i] - .5) * .1 - j * .5), r: mix(.24 + A[i] * .2 + d * .12, .82, worn) }; }, { mask: 1, env: 1.2 });
  // 厚鋼板地面：接縫、螺栓、磨亮的走道
  // 浮空平台：淺灰塗裝鋼甲板，細接縫、胎痕、磨亮的走道
  add('sdeck', 5, 2.4, (u, v, i, x, y) => { const px = (u * 2) % 1, py = (v * 4) % 1, j = Math.max(step(.984, .993, Math.abs(px - .5) * 2), step(.97, .985, Math.abs(py - .5) * 2)), bx = Math.min(px, 1 - px) * 2, by = Math.min(py, 1 - py), bolt = 1 - step(.03, .05, Math.hypot(bx - .08, by - .10)), id = Math.sin((u * 2 | 0) * 9.1 + (v * 4 | 0) * 37.7) * .5 + .5, rub = step(.5, .75, L[i]), scr = step(.94, .985, A[((y * 7 + x) % N) * N + (x * 2 % N)]) * .5, worn = step(.66, .72, A[i] * .55 + Bn[i] * .45); return { h: .5 - j * .5 + bolt * .25 + G[i] * .035 - worn * .12, c: gray(.47 + id * .045 + (A[i] - .5) * .09 - j * .24 - rub * .07 + scr * .06 - worn * .16, [.97, 1, 1.03]), r: .5 + G[i] * .18 - rub * .12 + worn * .15 }; }, { env: 1 });
  add('plate', 4, 4, (u, v, i) => { const px = (u * 2) % 1, py = (v * 4) % 1, j = Math.max(step(.982, .992, Math.abs(px - .5) * 2), step(.966, .985, Math.abs(py - .5) * 2)), bx = Math.min(px, 1 - px) * 2, by = Math.min(py, 1 - py), bolt = 1 - step(.035, .055, Math.hypot(bx - .09, by - .11)), id = Math.sin((u * 2 | 0) * 9.1 + (v * 4 | 0) * 37.7) * .5 + .5, rub = step(.45, .7, L[i]); return { h: .5 - j * .5 + bolt * .3 + G[i] * .03, c: gray(.25 + id * .05 + (A[i] - .5) * .12 - j * .2 + rub * .06 + bolt * .08, [.96, 1, 1.05]), r: .52 - rub * .2 + A[i] * .2 + j * .3, m: .78 - j * .4 }; }, { metalMap: true, env: 1.2 });
  // 天花板壓型鋼板
  add('rib', 1.5, 6, (u, v, i) => { const q = (u * 6) % 1, h = step(.08, .2, q) * (1 - step(.62, .74, q)), rust = step(.64, .72, A[i] * .6 + Bn[i] * .4); return { h: h * .8, a: 1 - rust, c: rust > .5 ? [.27 + G[i] * .1, .15, .09] : gray(.72 + h * .1 + (A[i] - .5) * .16), r: mix(.5 + A[i] * .2, .92, rust), m: .4 * (1 - rust) }; }, { metalMap: true, mask: 1 });
  // 鋼格柵：看得到底下是黑的
  add('grid', .8, 8, (u, v, i) => { const a = Math.abs((u * 20) % 1 - .5) * 2, b = Math.abs((v * 5) % 1 - .5) * 2, k = Math.max(step(.5, .62, a), step(.86, .92, b)); return { h: k, c: gray(k * (.42 + (A[i] - .5) * .16) + .025, [1, 1, 1.03]), r: mix(1, .38, k), m: k * .8 }; }, { metalMap: true, plain: 1 });
  // 木板
  add('wood', 2, 4, (u, v, i, x, y) => { const pl = v * 8, j = step(.93, .98, Math.abs(pl % 1 - .5) * 2), id = Math.sin((pl | 0) * 91.7) * .5 + .5, gr = A[((y * 5) % N) * N + (x >> 2)] * .6 + G[i] * .2; return { h: .5 - j * .5 + gr * .2, c: [cl(.34 + id * .09 - gr * .14 - j * .2), cl(.23 + id * .06 - gr * .1 - j * .14), cl(.15 + id * .04 - gr * .06 - j * .1)], r: .74 - gr * .1 }; });
  // 海邊的淺色木料、清水模、岩石與草皮
  add('oak', 2.4, 3, (u, v, i, x, y) => { const id = L[i], gr = A[((y * 5) % N) * N + (x >> 2)] * .55 + Bn[((y * 3) % N) * N + (x >> 2)] * .25 + G[i] * .2; return { h: .5 + gr * .2, c: [cl(.80 + id * .08 - gr * .30), cl(.62 + id * .07 - gr * .29), cl(.42 + id * .06 - gr * .24)], r: .62 + gr * .14 }; });
  add('slab', 4.8, 3, (u, v, i) => { const ry = v * 8, row = ry | 0, bx = u * 4 + (row % 2) * .5, bi = (bx | 0) % 4, fx = Math.abs(bx % 1 - .5) * 2, fy = Math.abs(ry % 1 - .5) * 2, m = Math.max(step(.972, .99, fx), step(.944, .98, fy)), q = Math.sin(row * 12.99 + bi * 78.23) * 43758.5, t = q - Math.floor(q), pit = step(.64, .74, Bn[i]); return { h: (1 - m) * (.5 + t * .06) + A[i] * .1 + G[i] * .05 - pit * .1, c: gray(.60 + (t - .5) * .13 + (A[i] - .5) * .12 - m * .26 - pit * .06 + (G[i] - .5) * .04, [1, .95 + t * .02, .85 + t * .06]), r: .74 + m * .2 }; });
  add('cast', 4, 2, (u, v, i) => { const pit = step(.66, .74, Bn[i]), sp = F[i] > .93 ? 1 : 0; return { h: .5 + A[i] * .12 + G[i] * .06 - pit * .22, c: gray(.70 + (A[i] - .5) * .12 - pit * .08 - sp * .12 + (G[i] - .5) * .05, [1, .985, .955]), r: .82 }; });
  add('rock', 3.5, 6, (u, v, i) => { const cr = 1 - step(.0, .035, Math.abs(A[i] * .6 + L[i] * .4 - .5)), st = Math.sin((v * 6 + (A[i] - .5) * 3) * Math.PI * 2) * .5 + .5, pit = step(.62, .72, Bn[i]); return { h: A[i] * .5 + Bn[i] * .4 + G[i] * .12 + st * .08 - cr * .3 - pit * .16, c: gray(.50 + (Bn[i] - .5) * .34 + st * .05 - cr * .18 - pit * .1 + (G[i] - .5) * .1, [1, .965, .90]), r: .9 }; });
  add('lawn', 1.8, 7, (u, v, i, x, y) => { const b = A[((y * 6) % N) * N + (x * 5 % N)] * .5 + G[i] * .5, q = L[i] * .5 + Bn[i] * .5; return { h: b * .8 + F[i] * .1, c: [cl(.13 + b * .20 + q * .08), cl(.24 + b * .34 + q * .06), cl(.06 + b * .12)], r: .9 }; });
  const flat = (o, tile = 1) => ({ mat: new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), tile });
  out.glass = flat({ roughness: .06, metalness: .25, envMapIntensity: 2.1 }); out.cloth = flat({ roughness: .92, side: THREE.DoubleSide }); out.neon = { mat: new THREE.MeshBasicMaterial({ vertexColors: true }), tile: 1 };
  const at = decalAtlas(), dm = { vertexColors: true, map: at, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }; out.decal = { mat: new THREE.MeshStandardMaterial({ ...dm, roughness: .6 }), tile: 1 }; out.lit = { mat: new THREE.MeshBasicMaterial({ vertexColors: true, map: at }), tile: 1 }; out.glow = { mat: new THREE.MeshBasicMaterial({ ...dm, blending: THREE.AdditiveBlending }), tile: 1 }; out.room = { mat: roomMat(), tile: 1 }; out.puddle = { mat: new THREE.MeshStandardMaterial({ ...dm, roughness: .2, metalness: 0, envMapIntensity: .8 }), tile: 1 };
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
