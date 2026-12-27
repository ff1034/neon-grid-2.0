// 第 8 章「深海機房」的建築：耐壓船殼、肋骨、水密門、天花板管線、觀景窗、地板上的積水與標線
import * as THREE from 'three';
import { DECAL as D } from './kit.js';
import { both, haz } from './grid.js';
import { cones, dust, beacon, fan, sparks, mist } from './scenic.js';
import { XK, TM, abyss, drips, jets, sheets, nulla, wetFloor } from './deepfx.js';
import { lit, dec, flange, elbow, DK, GR, LT, SG, CR, OR, YE, CU, RU, TE } from './deepprops.js';
import { valve, gauge, at } from './coastplus.js';
import { lathe, puff, exting } from './coastmore.js';
import { fill } from './deepfill.js';
const { PI, abs, floor, max, min, round, sin, cos, hypot } = Math, H2 = PI / 2, rng = s => { s = (abs(s * 7919 | 0) + 13) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

export const DEEP_LOOK = { closed: true, fog: 0x06161c, dens: .016, sky: [0x01060a, 0x020a10, 0x020a10], hemi: [0x9fc8d0, 0x2c4248, 1.0], sun: [0xcfeef4, .6], sunDir: [6, 50, 9], exposure: 1.2 };
export const DEEP_AIR = [
  { to: -52, hemi: [0xa8c8cc, 0x34484c, .70], sun: .45, fog: 0x0a1a1e, dens: .016, env: .75 },
  { to: -20, hemi: [0x9accd8, 0x2c4850, .72], sun: .4, fog: 0x06181f, dens: .0175, env: .7 },
  { to: 26, hemi: [0xc8b8a0, 0x40443c, .72], sun: .4, fog: 0x12140f, dens: .015, env: .7 },
  { to: 58, hemi: [0x9cc4d4, 0x2c4450, .76], sun: .45, fog: 0x06161e, dens: .014, env: .75 },
  { to: 999, hemi: [0xd0a498, 0x5c3c34, .8], sun: .5, fog: 0x1a0c0a, dens: .0125, env: .65 }];
/** 房間：x 範圍、半寬、高度、斜角、肋骨間距、腰線高度與兩段漆色 */
export const ROOMS = [
  { x0: -72, x1: -52, w: 6, h: 5, hs: .85, st: 2.5, lh: 1.5, low: SG, up: CR, rib: 0x4c6260 }, { x0: -52, x1: -20, w: 20, h: 7, hs: 1.2, st: 3.2, lh: 2.5, low: 0x35565e, up: 0x7e9094, rib: 0x40555c },
  { x0: -20, x1: 26, w: 22, h: 8, hs: 1.4, st: 3.54, lh: 2.6, low: 0x5c4e3c, up: 0x8e8878, rib: 0x504a40 }, { x0: 26, x1: 58, w: 20, h: 8, hs: .8, st: 3.2, lh: 2.9, low: 0x2e4f5c, up: 0x72868c, rib: 0x3a5058 },
  { x0: 58, x1: 92, w: 20, h: 12, hs: 1.7, st: 3.4, lh: 2.7, low: 0x6a3c30, up: 0x8a807a, rib: 0x504644 }];
const DOORS = [[-52, 0], [-20, -10.5], [-20, 10.5], [26, 0], [58, -15.5]], roomAt = (x, z) => ROOMS.find(r => x > r.x0 && x < r.x1 && abs(z) < r.w + .01);
const busy = (lv, wx, wz) => lv.level.boxes.some(b => b.f && b.y0 < 2 && wx > b.x0 - .7 && wx < b.x1 + .7 && wz > b.z0 - 1.2 && wz < b.z1 + 1.2);
const world = (K, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(K.m).toArray();

/** 圓舷窗：厚法蘭、螺栓、內斜面、可以蓋上的鐵蓋 */
function port(K, lv, x, y, r, ry, lid = 1) {
  lathe(K, 'dhull', [[r, .0], [r, .10], [r + .05, .17], [r + .20, .17], [r + .27, .10], [r + .30, 0]].reverse(), x, y, 0, { rx: H2, seg: 36, col: 0x9a9a88 }); K.ring('steel', x, y, .175, r + .03, .022, { rx: 0, col: CU });
  const n = K.hi ? 14 : 8; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; K.cyl('steel', x + cos(a) * (r + .125), y + sin(a) * (r + .125), .185, .030, .04, { axis: 'z', seg: 6, col: LT }); }
  if (lid && K.hi) { both(q => K.box('coat', x + r + .36, y + q * r * .3, .12, .16, .09, .10, { col: DK })); lathe(K, 'coat', [[0, 0], [r * .5, .05], [r + .06, .03], [r + .08, -.03], [0, -.03]].reverse(), x + r + .42, y, .12 + r + .10, { rx: 0, rz: -H2, seg: 26, col: 0x5a6a66 }); K.bar('steel', [x + r + .50, y - .12, .3 + r], [x + r + .50, y + .12, .3 + r], .03); }
  const p = world(K, x, y, .075); (lv.win ||= []).push([...p, ry, r * 2, r * 2, 1]); K.quad('decal', x, y - r - .9, .062, r * 1.6, 1.3, D.streak, { k: 1 });
}
/** 中央機房的大觀景窗：三層玻璃、直櫺、上下兩道厚框 */
function panorama(K, lv, ry) {
  const L = 14.6, y0 = 3.25, y1 = 6.75, h = y1 - y0, y = (y0 + y1) / 2; (lv.win ||= []).push([...world(K, 0, y, .06), ry, L, h, 0]);
  both(s => { K.box('dhull', 0, y + s * (h / 2 + .2), .22, L + .9, .42, .44, { col: 0x6c7c7c, b: .04 }); K.box('coat', 0, y + s * (h / 2 - .02), .16, L, .10, .30, { col: DK, b: 0 }); K.box('dhull', s * (L / 2 + .22), y, .22, .46, h + .1, .44, { col: 0x6c7c7c, b: .04 }); for (let i = 0; i < 24; i++) K.cyl('steel', -L / 2 + .3 + i * (L - .6) / 23, y + s * (h / 2 + .2), .45, .045, .05, { axis: 'z', seg: 6, col: LT }); });
  for (let i = 1; i < 6; i++) { const x = -L / 2 + L * i / 6; K.box('coat', x, y, .16, .14, h, .28, { col: 0x46565a, b: .02 }); K.box('steel', x, y, .31, .06, h, .03, { col: 0x8a9698, b: 0 }); both(s => K.bar('coat', [x, y + s * (h / 2 - .02), .16], [x + s * .0 + .34, y + s * (h / 2 - .36), .16], .08, { col: 0x46565a })); }
  K.box('neon', 0, y0 - .02, .43, L * .96, .03, .03, { col: 0x3ac8d8, k: 1.1, b: 0 }); for (let i = 0; i < 6; i++) K.quad('decal', -L / 2 + (i + .5) * L / 6, y0 - .75, .07, 1.6, 1.2, D.streak);
}

/* ---------- 牆 ---------- */
export function deepWall(K, b, lv) {
  const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, ax = b.x1 - b.x0 > b.z1 - b.z0; K.cast = false;
  both(s => {
    const qx = ax ? x : s > 0 ? b.x1 + .2 : b.x0 - .2, R = roomAt(qx, ax ? (s > 0 ? b.z1 + .2 : b.z0 - .2) : max(-5, min(5, z))); if (!R) return; const lo = ax ? max(b.x0, R.x0) : max(b.z0, -R.w), hi = ax ? min(b.x1, R.x1) : min(b.z1, R.w), L = hi - lo, top = min(b.y1, R.h); if (L < .6 || top - b.y0 < .3) return; const c = (lo + hi) / 2, ry = ax ? (s > 0 ? 0 : PI) : s * H2, I = ROOMS.indexOf(R), H = R.h, hs = ax ? R.hs : 0;
    ax ? K.at(c, 0, s > 0 ? b.z1 : b.z0, ry) : K.at(s > 0 ? b.x1 : b.x0, 0, c, ry); const wx = p => ax ? c + (s > 0 ? p : -p) : (s > 0 ? b.x1 + .6 : b.x0 - .6), wz = p => ax ? (s > 0 ? b.z1 + .6 : b.z0 - .6) : c - s * p;
    if (b.y0 > .1) { if (b.y0 < 5) { K.box('dhull', 0, (b.y0 + top) / 2, .03, L, top - b.y0, .06, { col: R.up, k: .82, b: 0 }); K.box('coat', 0, top - .14, .10, L, .28, .2, { col: R.rib, b: 0 }); } else { K.box('dhull', 0, (b.y0 + top) / 2, .03, L, top - b.y0, .06, { col: R.up, k: .8, b: 0 }); for (let i = 0; i < 12; i++) K.box('coat', -L / 2 + .3 + i * (L - .6) / 11, (b.y0 + top) / 2, .15, .14, top - b.y0, .24, { col: R.rib, b: 0 }); } return; }
    const n = max(1, round(L / R.st)), w = L / n, Q = rng(b.x0 * 3.1 + b.z0 * 7.7 + s), pano = I === 3 && ax;
    // 兩段漆、中間的護木與螢光逃生條
    K.box('dhull', 0, R.lh / 2, .035, L, R.lh, .07, { col: R.low, b: 0 }); K.box('dhull', 0, (R.lh + H) / 2, .02, L, H - R.lh, .04, { col: R.up, k: .82, b: 0 }); K.box('coat', 0, .13, .07, L, .26, .14, { col: DK, b: 0 }); K.box('coat', 0, R.lh, .08, L, .16, .10, { col: R.rib, k: .8, b: 0 }); K.box('neon', 0, .30, .078, L, .035, .01, { col: 0x5af0a0, k: .55, b: 0 });
    // 水痕：曾經淹到膝蓋的高度
    K.box('plain', 0, .62, .0715, L, .05, .004, { col: 0xb8c0ac, k: .8, b: 0 }); if (pano) panorama(K, lv, ry);
    for (let i = 0; i <= n; i++) { // 肋骨：腹板、翼板、減重孔、腳座
      const p = max(-L / 2 + .16, min(L / 2 - .16, -L / 2 + i * w)), cd = I === 4 ? .46 : I ? .34 : .22, y1 = H - hs, cut = pano && abs(p) < 7.7, seg = cut ? [[0, 3.0], [7.0, y1]] : [[0, y1]]; for (const [a, e] of seg) if (e > a) { K.box('coat', p, (a + e) / 2, cd / 2, .07, e - a, cd, { col: R.rib, b: 0 }); K.box('coat', p, (a + e) / 2, cd, .30, e - a, .05, { col: R.rib, k: 1.12, b: 0 }); if (K.hi) for (let y = a + .55; y < e - .3; y += .62) both(q => K.cyl('plain', p + q * .037, y, cd * .5, cd * .27, .004, { axis: 'x', seg: 12, col: 0x0c1214 })); }
      K.box('coat', p, .14, cd / 2 + .05, .44, .28, cd + .12, { col: DK, b: .02 }); if (hs) { K.bar('coat', [p, y1 - .06, cd], [p, H - .12, cd + hs], .30, { h: .06, col: R.rib }); K.bar('coat', [p, y1 - .06, cd * .4], [p, H - .1, cd * .4 + hs], .07, { h: cd, col: R.rib }); }
      if (I === 4) { K.box('coat', p, 1.5, cd + .03, .31, 1.5, .02, { col: YE, k: .85, b: 0 }); haz(K, p, 1.5, cd + .045, .28, .5); K.box('neon', p, 6.5, cd + .03, .05, 5, .02, { col: 0xff4a2a, k: 1.2, b: 0 }); } }
    if (hs) { K.box('dhull', 0, H - hs / 2, hs / 2, L, hs * 1.414, .06, { rx: PI / 4, col: R.up, k: .72, b: 0 }); if (pano || !I) for (const o of [.35, .68]) K.cyl('steel', 0, H - hs + hs * o - .10, hs * o + .10, .055, L, { axis: 'x', seg: 8, col: [CU, TE][o > .5 | 0] }); }
    // 水平加強肋與管線
    for (const y of { 1: [3.0, 5.0], 2: [3.1, 5.4], 3: pano ? [] : [3.4, 5.6], 4: [4.6, 6.6, 8.6] }[I] || []) { K.box('coat', 0, y, .10, L, .05, .20, { col: R.rib, b: 0 }); K.box('coat', 0, y, .20, L, .14, .03, { col: R.rib, k: 1.1, b: 0 }); }
    const cd = I === 4 ? .46 : I ? .34 : .22, rows = { 0: ax ? [] : [[3.9, .05, CU]], 1: [[5.52, .13, TE], [5.22, .07, CU]], 2: [[6.35, .16, 0x8a7a5a], [5.95, .09, CU], [5.72, .05, RU]], 3: pano ? [] : [[7.1, .14, TE], [6.8, .08, CU]], 4: [[9.8, .22, RU], [9.3, .12, 0x9aa09c], [9.02, .07, CU]] }[I]; const overSign = !ax && (I === 1 || I === 2 || I === 3);
    if (!overSign) for (const [y, r, q] of rows) { K.cyl('steel', 0, y, cd + r + .05, r, L, { axis: 'x', seg: r > .1 ? 14 : 8, col: q }); for (let i = 0; i < n; i++) { const p = -L / 2 + (i + .5) * w; if (r > .1) flange(K, p + r, y, cd + r + .05, r * 1.4, 'x'); K.box('coat', -L / 2 + i * w + .24, y, cd + r * .5, .05, r * 2.5, r + .1, { col: DK, b: 0 }); } }
    // 每跨的東西
    for (let i = 0; i < n; i++) {
      const p = -L / 2 + (i + .5) * w, q = Q(), full = busy(lv, wx(p), wz(p)) || !!lv.level.sets?.some(e => Math.hypot(e.m[0] - wx(p), e.m[2] - wz(p)) < 1.9), door = !ax && lv.level.boxes.some(e => e.wall && e.y0 > .1 && abs((e.x0 + e.x1) / 2 - (b.x0 + b.x1) / 2) < .1 && abs(wz(p) - (e.z0 + e.z1) / 2) < (e.z1 - e.z0) / 2 + 1); K.quad('decal', p + (Q() - .5) * w * .4, H * .5, .074, w * .6, H * .42, D.streak, { k: .8 });
      // 舷窗
      if (ax && I < 3 && (I ? i % 2 === (s > 0 ? 0 : 1) : i % 3 !== 1)) port(K, lv, p, I ? 4.05 : 2.95, I ? .68 : .46, ry, I); else if (ax && I === 4 && i % 3 === 1) port(K, lv, p, 7.6, .85, ry, 1);
      else if (ax && !pano) { const y = I ? 4.0 : 2.85; if (q < .3) { K.box('coat', p, y, .12, 1.3, .8, .16, { col: DK, b: .02 }); for (let j = 0; j < 7; j++) K.box('steel', p, y - .3 + j * .1, .21, 1.16, .07, .03, { rx: .6, col: 0x7c8a8c, b: 0 }); } else if (q < .6) { K.box('coat', p - .3, y, .16, .6, .8, .24, { col: 0x6f7f7c, b: .03 }); K.box('coat', p - .3, y, .285, .5, .7, .02, { col: 0x7f8f8a, b: .01 }); for (let j = 0; j < 3; j++) K.cyl('neon', p - .44 + j * .14, y + .26, .30, .02, .02, { axis: 'z', seg: 8, col: [0x5af0a0, 0xffb040, 0x59646c][j], k: j < 2 ? 1.2 : .3 }); for (let j = 0; j < 3; j++) K.tube('plain', [[p - .5 + j * .2, y + .4, .16], [p - .5 + j * .2, y + .75, .18], [p - .1 + j * .3, y + 1.0, .2]], .028, { n: 8, col: [DK, 0x8a3a28, DK][j] }); } else { for (let j = 0; j < 4; j++) K.ring('plain', p, y - j * .02, .14 + j * .05, .34 - j * .02, .032, { rx: .1, col: [DK, 0x2a3034, 0x7a3a24, DK][j] }); K.box('steel', p, y + .34, .14, .10, .10, .24, { col: LT }); } }
      if (full || door) continue; // 牆腳沒有設備的地方才放矮的東西
      if (q < .22) { K.box('paint', p, 1.25, .17, .72, .9, .24, { col: 0xa82c1c, b: .03 }); K.ring('steel', p, 1.25, .30, .24, .035, { rx: 0, col: 0xd8d8d0 }); for (let j = 0; j < 4; j++) K.ring('plain', p, 1.25, .305, .06 + j * .045, .02, { rx: 0, col: 0xc8b890 }); exting(K, p + .62, .45, .22); }
      else if (q < .44) { K.cyl('steel', p, 1.3, .22, .09, 2.3, { seg: 14, col: TE }); flange(K, p, .7, .22, .15); flange(K, p, 1.9, .22, .15); valve(K, p, 1.3, .42, .2); K.cyl('steel', p, 1.3, .3, .04, .2, { axis: 'z', seg: 8 }); gauge(K, p + .26, 1.75, .16, .09, q * 9); K.bar('steel', [p + .08, 1.75, .2], [p + .26, 1.75, .16], .025); }
      else if (q < .66) { K.box('coat', p, 1.3, .16, 1.0, 1.3, .22, { col: 0x5f706e, b: .03 }); both(e => { K.box('coat', p + e * .24, 1.3, .28, .45, 1.2, .02, { col: 0x6f807c, b: .01 }); K.box('plain', p + e * .06, 1.3, .30, .03, .16, .03, { col: DK }); }); dec(K, 'w3', p, 1.65, .295, .8, .2); }
      else if (q < .84) { K.ring('paint', p, 1.55, .15, .30, .075, { rx: 0, col: OR }); for (let j = 0; j < 4; j++) K.box('plain', p + cos(j * H2 + .78) * .3, 1.55 + sin(j * H2 + .78) * .3, .15, .17, .17, .16, { rz: j * H2 + .78, col: 0xe8e8e0, b: .02 }); K.tube('plain', [[p - .3, 1.3, .18], [p - .1, 1.05, .22], [p + .2, 1.08, .2], [p + .32, 1.35, .18]], .014, { n: 10, col: 0xe0d8c0 }); }
      else { K.box('coat', p, 1.45, .14, .34, .5, .16, { col: 0xc8b030, b: .03 }); puff(K, 'plain', p, 1.5, .25, .09, .34, .08, { col: DK, e: .5 }); K.tube('plain', [[p, 1.32, .25], [p + .08, 1.05, .2], [p - .05, .98, .2], [p, 1.22, .22]], .012, { n: 10, col: DK }); }
    }
  }); K.cast = true;
}

/* ---------- 天花板 ---------- */
export function deepCeil(K, b, lv) {
  const x = (b.x0 + b.x1) / 2, R = ROOMS.find(r => x > r.x0 && x < r.x1), I = ROOMS.indexOf(R), y = R.h, L = R.x1 - R.x0 - .5, w = R.w * 2 - .5, n = round(L / R.st), q = rng(I * 7 + 3); K.cast = false; K.at(x, y, 0); K.box('dhull', 0, -.03, 0, L, .06, w, { col: R.up, k: .5, b: 0 });
  const bd = [.16, .30, .34, .34, .5][I]; for (let i = 0; i <= n; i++) { const p = max(-L / 2 + .16, min(L / 2 - .16, -L / 2 + i * L / n)); K.box('coat', p, -.06 - bd / 2, 0, .07, bd, w - R.hs * 1.6, { col: R.rib, b: 0 }); K.box('coat', p, -.06 - bd, 0, .30, .05, w - R.hs * 1.6, { col: R.rib, k: 1.1, b: 0 }); if (I) for (let j = -2; j <= 2; j++) K.box('coat', p, -.10, j * w * .19, .5, .1, .5, { col: R.rib, k: .9, b: 0 }); }
  for (let j = -2; j <= 2; j++) K.box('coat', 0, -.12, j * w * .19, L, .14, .09, { col: R.rib, k: .8, b: 0 });
  const tray = (z, h, wd = .62, c = 6) => { K.at(x, y - h, z); both(s => K.box('steel', 0, 0, s * wd / 2, L - .5, .11, .025, { col: 0x8a9698, b: 0 })); for (let i = 0; i < L / .5; i++) K.box('steel', -L / 2 + .4 + i * .5, -.045, 0, .04, .02, wd, { col: 0x8a9698, b: 0 }); for (let i = 0; i < c; i++) K.cyl('plain', 0, .02 + (i % 2) * .03, -wd / 2 + .09 + i * (wd - .18) / (c - 1), .038 + (i % 3) * .012, L - .5, { axis: 'x', seg: 7, col: [DK, 0x1f5a78, DK, 0xa84a20, 0x2a3034, 0xb89020][i % 6] }); for (let i = 0; i <= L / 2.4; i++) both(s => K.bar('steel', [-L / 2 + .5 + i * 2.4, 0, s * wd / 2], [-L / 2 + .5 + i * 2.4, h - .1, s * wd / 2], .018, { col: DK })); };
  const pipe = (z, h, r, c) => { K.at(x, y - h, z); K.cyl('steel', 0, 0, 0, r, L, { axis: 'x', seg: r > .12 ? 18 : 10, col: c }); for (let i = 0; i < L / 3.2; i++) { const p = -L / 2 + 1.1 + i * 3.2; if (r > .09) flange(K, p, 0, 0, r * 1.32, 'x', GR); K.ring('coat', p + 1.1, 0, 0, r + .02, .022, { rx: 0, ry: H2, col: DK }); K.bar('coat', [p + 1.1, r, 0], [p + 1.1, h - .1, 0], .035, { col: DK }); } };
  const duct = (z, h, dw, dh, c) => { K.at(x, y - h, z); K.box('steel', 0, 0, 0, L - .4, dh, dw, { col: c, b: .02 }); for (let i = 0; i <= L / 1.6; i++) { K.box('steel', -L / 2 + .3 + i * 1.6, 0, 0, .05, dh + .07, dw + .07, { col: c, k: .8, b: 0 }); if (i % 3 === 1) { K.box('plain', -L / 2 + 1.1 + i * 1.6, -dh / 2 - .012, 0, .9, .03, dw * .7, { col: 0x0c1214, b: 0 }); for (let j = 0; j < 6; j++) K.box('steel', -L / 2 + .72 + i * 1.6 + j * .15, -dh / 2 - .03, 0, .10, .02, dw * .7, { rz: .5, col: 0x8a9698, b: 0 }); } } };
  const sprink = (z, h) => { K.at(x, y - h, z); K.cyl('steel', 0, 0, 0, .035, L, { axis: 'x', seg: 8, col: 0xb03820 }); for (let i = 0; i < L / 3; i++) { K.cyl('steel', -L / 2 + 1.5 + i * 3, -.09, 0, .016, .16, { seg: 6, col: CU }); K.cyl('steel', -L / 2 + 1.5 + i * 3, -.17, 0, .045, .01, { seg: 10, col: CU }); } };
  if (!I) { tray(-3.7, .42, .5, 5); pipe(3.6, .45, .15, 0x8a9690); pipe(4.05, .40, .08, CU); sprink(3.1, .34); }
  if (I === 1) { duct(-16, 1.0, 1.2, .6, 0x7e8e92); duct(16, 1.0, 1.2, .6, 0x7e8e92); for (const s of [1, -1]) { tray(s * 12, .95, .9, 8); pipe(s * 8.3, .75, .20, 0x3a7a90); pipe(s * 7.7, .75, .20, 0xa04830); sprink(s * 5, .5); } tray(0, .95, .8, 7); }
  if (I === 2) { duct(-18.4, 1.1, 1.2, .6, 0x7e7a6c); duct(18.4, 1.1, 1.2, .6, 0x7e7a6c); for (const s of [1, -1]) { tray(s * 14, .95, .9, 8); pipe(s * 10.4, .9, .24, 0x8a7a5a); pipe(s * 9.6, .8, .14, CU); tray(s * 5, .95, .7, 6); sprink(s * 7.4, .55); } }
  if (I === 3) { duct(-13.5, 1.05, 1.3, .65, 0x6c8088); duct(13.5, 1.05, 1.3, .65, 0x6c8088); for (const s of [1, -1]) { tray(s * 9, .85, .9, 8); pipe(s * 6.4, .75, .18, TE); sprink(s * 11, .5); } }
  if (I === 4) { duct(-8, 1.5, 1.5, .8, 0x7a6a62); duct(14.6, 1.6, 1.4, .8, 0x7a6a62); pipe(-3, 1.2, .3, RU); pipe(-1.8, 1.2, .2, 0x9aa09c); pipe(9.4, 1.1, .24, TE); tray(2.5, 1.2, .9, 8); tray(-12, 1.2, .9, 8); sprink(6, .8); }
  K.cast = true;
}

/* ---------- 水密門 ---------- */
function portal(K, lv, x, z, w, s, name, open = .5) {
  K.at(x + s * .25, 0, z, s * H2); const h = 3.6, o = w / 2; both(q => { K.box('dhull', q * (o + .22), h / 2, .10, .44, h, .22, { col: 0x8a8a78, b: .03 }); K.box('coat', q * (o + .04), h / 2, .16, .10, h, .34, { col: DK, b: .02 }); K.box('coat', q * (o + .24), 1.1, .225, .3, 1.7, .02, { col: YE, k: .85, b: 0 }); haz(K, q * (o + .24), 1.1, .24, .28, 1.0); for (let i = 0; i < 5; i++) { K.box('steel', q * (o + .06), .45 + i * .68, .34, .20, .11, .07, { col: 0xaab2b0, b: .015 }); K.cyl('steel', q * (o + .19), .45 + i * .68, .32, .05, .12, { axis: 'z', seg: 10, col: CU }); } K.box('neon', q * (o - .02), h / 2, .10, .02, h * .86, .04, { col: name ? 0x5af0a0 : 0xff4a2a, k: 1.2, b: 0 }); });
  K.box('dhull', 0, h + .09, .10, w + .88, .18, .22, { col: 0x8a8a78, b: .02 }); K.box('coat', 0, h + .02, .16, w, .08, .34, { col: DK, b: 0 }); K.box('coat', 0, .03, .1, w + .5, .06, .5, { col: DK, b: .01 }); K.box('coat', 0, .065, .1, w, .012, .46, { col: YE, k: .7, b: 0 }); both(q => { K.cyl('steel', q * (o + .56), 2.9, .20, .06, 1.1, { seg: 12, col: 0xaab2b0 }); K.cyl('steel', q * (o + .56), 2.1, .20, .035, .7, { seg: 10, col: 0xdfe6e8 }); K.box('coat', q * (o + .56), 1.7, .16, .2, .16, .24, { col: DK }); });
  K.box('coat', -o - .95, 1.45, .14, .34, .5, .16, { col: 0x5a6a68, b: .02 }); K.box('neon', -o - .95, 1.55, .225, .22, .14, .01, { col: name ? 0x2fd0a0 : 0xd84a30, k: .9, b: 0 }); valve(K, -o - .95, 1.32, .27, .07, 0xc8a020); dec(K, 'w1', o + 1.45, 2.24, .09, 1.2, .3);
}

/* ---------- 燈具 ---------- */
function lamps(K, lv) {
  const cn = []; for (const [x, y, z, c, k, bare, kind] of lv.level.lights) { if (bare === 2) continue; const R = roomAt(x, z), H = R.h, dead = kind === 'dead'; K.at(x, y, z); K.cast = false;
    both(s => K.bar('steel', [s * .5, .1, 0], [s * .5, H - y - .1, 0], .03, { col: DK })); K.box('coat', 0, .08, 0, 1.5, .10, .34, { col: 0x5a6a68, b: .02 }); K.box('coat', 0, .02, 0, 1.4, .06, .28, { col: DK, b: .01 }); K.cyl('neon', 0, -.05, 0, .06, 1.24, { axis: 'x', seg: 10, col: c, k: 2.0 }); if (K.hi) { for (let i = 0; i < 6; i++) K.ring('steel', -.55 + i * .22, -.03, 0, .12, .009, { rx: 0, ry: H2, col: LT }); both(s => K.cyl('steel', 0, -.10, s * .09, .008, 1.2, { axis: 'x', seg: 5, col: LT })); } K.cast = true; cn.push([x, y - .1, z, 1.7, min(y - .3, 5), c, .055]); }
  cones(lv, cn);
}

/* ---------- 主題佈置 ---------- */
export function dressDeep(K, lv) {
  const Z = [[], [], [], [], []], rec = (i, f) => { const n = lv.g.children.length; f(); for (let j = n; j < lv.g.children.length; j++) Z[i].push(lv.g.children[j]); }; lv.rec = rec; let first = true;
  // 隔兩個房間以上、又不在門口附近，就整區不畫
  lv.anim.push((t, dt, cam) => { TM.value = t; if (first) { first = false; lv.g.traverse(o => { const m = /^kit .*?([0-4])c?$/.exec(o.name || ''); if (m) Z[m[1]].push(o); }); } const i = ROOMS.findIndex(r => cam.x < r.x1), me = i < 0 ? 4 : i, near = DOORS.some(d => hypot(d[0] - cam.x, d[1] - cam.z) < 13); for (let k = 0; k < 5; k++) { const d = abs(k - me), on = d < 2 || (d === 2 && near); if (Z[k].on !== on) { Z[k].on = on; for (const o of Z[k]) o.visible = on; } } });
  lv.softTex; if (!lv.mobile) { wetFloor(lv.mats.dfloor.mat); }
  portal(K, lv, -52, 0, 6, -1, 1); portal(K, lv, -52, 0, 6, 1, 1); for (const z of [-10.5, 10.5]) { portal(K, lv, -20, z, 5, -1, 0); portal(K, lv, -20, z, 5, 1, 0); } portal(K, lv, 26, 0, 6, -1, 0); portal(K, lv, 26, 0, 6, 1, 0); portal(K, lv, 58, -15.5, 5, -1, 1); portal(K, lv, 58, -15.5, 5, 1, 1);
  lamps(K, lv); dock(K, lv); fill(K, lv, rec, ROOMS);
  // 窗、漏水、空氣
  const wins = [[], [], [], [], []]; for (const q of lv.win || []) wins[max(0, ROOMS.findIndex(r => q[0] < r.x1 + .3))].push(q); wins.forEach((q, i) => q.length && rec(i, () => abyss(lv, q)));
  dust(lv, 0xbfe8f0, .16); rec(1, () => mist(lv, -51, -19, -21, 19, .10, 0x9fd0dc, .10)); rec(2, () => mist(lv, -19, -21, 25, 21, .10, 0xd8c8a8, .08));
  rec(3, () => nulla(lv, 42, 5.35, 0, 2.7));
}
/** 入口：你從潛艇爬進來的對接口 */
function dock(K, lv) {
  K.at(-71.75, 1.75, 0, H2); lathe(K, 'dhull', [[1.28, 0], [1.28, .34], [1.36, .42], [1.66, .42], [1.74, .30], [1.92, .12], [1.96, 0]].reverse(), 0, 0, 0, { rx: H2, seg: 44, col: 0x9a9a88 }); K.ring('plain', 0, 0, .42, 1.42, .045, { rx: 0, col: DK }); for (let i = 0; i < 20; i++) { const a = i * PI / 10; K.cyl('steel', cos(a) * 1.56, sin(a) * 1.56, .44, .05, .06, { axis: 'z', seg: 6, col: LT }); } for (let i = 0; i < 8; i++) { const a = i * PI / 4 + .39; K.box('coat', cos(a) * 1.82, sin(a) * 1.82, .24, .34, .18, .34, { rz: a, col: YE, k: .85, b: .02 }); }
  // 潛艇那一側：關上的圓艙蓋與轉輪
  lathe(K, 'dhull', [[0, .22], [.5, .20], [1.0, .12], [1.26, .02]].reverse(), 0, 0, .02, { rx: H2, seg: 40, col: 0xc89a3c }); K.ring('steel', 0, 0, .22, .42, .035, { rx: 0, col: LT }); for (let i = 0; i < 5; i++) K.bar('steel', [0, 0, .26], [cos(i * 1.2566) * .42, sin(i * 1.2566) * .42, .24], .045); K.cyl('steel', 0, 0, .25, .09, .12, { axis: 'z', seg: 14 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .5; K.bar('steel', [cos(a) * .55, sin(a) * .55, .2], [cos(a) * 1.16, sin(a) * 1.16, .09], .06, { col: 0x8a9290 }); }
  K.at(-71.75, 0, 0, H2); both(s => { K.box('coat', s * 4.0, 3.3, .32, 2.3, .62, .05, { col: DK, b: .01 }); both(q => K.box('coat', s * 4.0 + q * .8, 3.3, .18, .08, .3, .28, { col: DK })); }); dec(K, 'depth', 4.0, 3.3, .35, 2.1, .525); dec(K, 'z0', -4.0, 3.3, .35, 2.1, .525); K.box('metal', 0, .22, .95, 2.4, .08, .9, { b: 0 }); both(s => { K.box('coat', s * 1.1, .10, .95, .08, .2, .85, { col: DK }); K.cyl('steel', s * 1.75, 1.0, 1.0, .028, 2, { seg: 8, col: YE }); K.ball('steel', s * 1.75, 2.0, 1.0, .045, { col: YE }); }); haz(K, 0, .13, 1.41, 2.4, .14);
}
