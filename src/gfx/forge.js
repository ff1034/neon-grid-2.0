// 第 6 章「鍛造之心」的建築：五個房間各自的牆、屋頂、門、燈，加上天車、流槽、地溝與標線
import * as THREE from 'three';
import { DECAL as D } from './kit.js';
import { radial } from './textures.js';
import { truss, haz } from './grid.js';
import { cones, dust, beacon, fan, sparks, mist } from './scenic.js';
import { MK, sub1, flock, cinders } from './magmafx.js';
import { put } from './bodyparts.js';
import { panelbox } from './magmaprops.js';
import { FK, pools, puffs, runner } from './forgefx.js';
import { lit, dec, flange } from './forgeprops.js';
const { PI, abs, floor, max, min, round, sin, cos, hypot } = Math, H2 = PI / 2, YE = 0xd0951c, DK = 0x22262b, GR = 0x59636c, LT = 0x9aa3ab, ST = 0x4c545c, TE = 0x3f7480, RU = 0x7a4630, CU = 0xb8763a, SI = 0x8b99a0;
const both = f => { for (const s of [1, -1]) f(s); }, ry = s => s > 0 ? 0 : PI, rng = s => { s = (abs(s * 7919 | 0) + 13) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

export const FORGE_LOOK = { closed: true, fog: 0x1c1614, dens: .0105, sky: [0x100a08, 0x1c1410, 0x1c1410], hemi: [0xe8e0dc, 0x8a7468, 1.3], sun: [0xfff0e0, 1.4], sunDir: [8, 50, 10], exposure: 1.12 };
export const FORGE_AIR = [
  { to: -46, hemi: [0xe8e4e0, 0x8a8078, 1.25], sun: 1.1, fog: 0x1b1a1a, dens: .012, env: .8 },
  { to: -8, hemi: [0xd4ecf4, 0x4a7480, 1.3], sun: 1.2, fog: 0x10222a, dens: .0135, env: .9 },
  { to: 24, hemi: [0xf0e2d4, 0x9a6e54, 1.25], sun: 1.2, fog: 0x21170f, dens: .012, env: .85 },
  { to: 70, hemi: [0xe4dcd8, 0x9a7260, 1.35], sun: 1.4, fog: 0x1e1310, dens: .0095, env: .8 },
  { to: 999, hemi: [0xe8c8c0, 0x8a4a40, 1.05], sun: .9, fog: 0x240e0c, dens: .013, env: .7 }];

/** 房間：範圍、半寬、高度、風格 */
const ROOMS = [{ x0: -72, x1: -46, w: 6, h: 6, k: 'way' }, { x0: -46, x1: -8, w: 23, h: 11, k: 'cool' }, { x0: -8, x1: 24, w: 18, h: 8, k: 'cast' }, { x0: 24, x1: 70, w: 27, h: 16, k: 'core' }, { x0: 70, x1: 106, w: 6, h: 6, k: 'exit' }];
const STY = { way: { low: 0x5a6468, up: 0x8a9496, col: 0x4a5256, line: 0xffd8a0, lh: 1.9, step: 3.2 }, cool: { low: 0x2f5f6c, up: 0x7f959c, col: 0x4a5c64, line: 0x6fe0ff, lh: 2.7, step: 3.8 }, cast: { low: 0x5c4a40, up: 0, col: 0x5a4c44, line: 0xffb060, lh: 2.2, step: 4 }, core: { low: 0x3c474c, up: 0x646a6c, col: 0x40464a, line: 0xff7a2a, lh: 3.2, step: 5.75 }, exit: { low: 0x6a3a30, up: 0x8a7a72, col: 0x4a403e, line: 0xff5a3a, lh: 1.9, step: 3.6 } };
const roomAt = (x, z) => ROOMS.find(r => x > r.x0 && x < r.x1 && abs(z) < r.w);

/* ---------- 牆 ---------- */
export function forgeWall(K, b) {
  const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, ax = b.x1 - b.x0 > b.z1 - b.z0, T = ax ? b.z1 - b.z0 : b.x1 - b.x0; K.cast = false;
  both(s => {
    const px = ax ? x : b.x0 - .2, qx = ax ? x : s > 0 ? b.x1 + .2 : px, qz = ax ? (s > 0 ? b.z1 + .2 : b.z0 - .2) : z, R = roomAt(qx, ax ? qz : max(-5, min(5, z))); if (!R) return; const S = STY[R.k];
    // 只畫這個房間看得到的範圍
    const lo = ax ? max(b.x0, R.x0) : max(b.z0, -R.w), hi = ax ? min(b.x1, R.x1) : min(b.z1, R.w), L = hi - lo, top = min(b.y1, R.h); if (L < 1.2 || top - b.y0 < .3) return; const c = (lo + hi) / 2;
    // 本地座標：x 沿著牆、+z 朝房間
    ax ? K.at(c, 0, s > 0 ? b.z1 : b.z0, ry(s)) : K.at(s > 0 ? b.x1 : b.x0, 0, c, s * H2); const ground = b.y0 < .1, n = max(1, round(L / S.step)), w = L / n, H = R.h;
    if (!ground) { K.box('coat', 0, top - .5, .06, L, .5, .12, { col: S.col }); return; }
    K.box('coat', 0, .16, .08, L, .32, .16, { col: DK, b: 0 }); haz(K, 0, .4, .1, L, .14);
    for (let i = 0; i < n; i++) { const p = -L / 2 + (i + .5) * w; K.box('paint', p, .5 + (S.lh - .5) / 2, .05, w - .5, S.lh - .5, .1, { col: S.low, b: .02 }); K.box('paint', p, .5 + (S.lh - .5) / 2, .1, w - 1.1, S.lh - 1.1, .05, { col: S.low, k: 1.18, b: .02 }); if (K.hi) both(e => both(u => K.cyl('steel', p + e * (w / 2 - .38), .5 + (S.lh - .5) / 2 + u * (S.lh / 2 - .42), .11, .03, .03, { axis: 'z', seg: 6, col: LT })));
      if (S.up) for (let y = S.lh + .25; y + 1.5 < H - 1; y += 1.75) { const q = ((y * 3 | 0) + i * 5 + (x | 0)) % 6; K.box('paint', p, y + .8, .04, w - .5, 1.6, .08, { col: q ? S.up : S.low, k: q ? .86 + (q % 3) * .06 : 1, b: .02 }); } }
    K.box('neon', 0, S.lh + .1, .07, L - .3, .05, .03, { col: S.line, k: 1.5, b: 0 }); K.box('coat', 0, S.lh + .1, .04, L, .16, .06, { col: DK, b: 0 });
    // 柱：工字鋼，核心室的更粗、有斜撐
    const big = R.k === 'core', cw = big ? .7 : .34, cd = big ? .62 : .26; for (let i = 0; i <= n; i++) { const p = max(-L / 2 + cw / 2, min(L / 2 - cw / 2, -L / 2 + i * w)); K.box('coat', p, H / 2, cd - .03, cw, H, .06, { col: S.col, b: 0 }); K.box('coat', p, H / 2, cd / 2, cw * .3, H, cd, { col: S.col, b: 0 }); K.box('coat', p, .16, cd / 2 + .06, cw + .16, .32, cd + .14, { col: DK, b: .02 }); if (big) { for (let y = 1.4; y < H - 1; y += 1.9) K.box('coat', p, y, cd / 2, cw, .07, cd, { col: S.col, b: 0 }); K.box('coat', p, 2.0, cd + .02, cw + .02, 1.6, .05, { col: YE, k: .85, b: 0 }); haz(K, p, 1.35, cd + .05, cw, .26); K.box('neon', p, 7.2, cd + .01, .08, 4.2, .03, { col: S.line, k: 1.5, b: 0 }); K.box('coat', p, 13.0, cd + .3, .6, .5, .7, { col: ST }); K.bar('coat', [p, 11.4, cd], [p, 12.8, cd + .5], .2, { col: ST }); } }
    // 沿牆的管線
    const rows = { way: [[4.9, .1, SI], [5.2, .07, RU]], cool: [[H - .9, .24, SI], [H - 1.5, .16, TE], [H - 1.95, .1, 0xa8b4b8]], cast: [[6.6, .16, RU], [6.2, .1, SI], [5.85, .07, 0x8a7040]], core: [[10.4, .3, 0x7c8488], [9.7, .18, RU], [9.25, .1, CU]], exit: [[4.9, .1, 0xa8321e], [5.2, .07, SI]] }[R.k]; for (const [y, r, q] of rows) { K.cyl('steel', 0, y, cd + r + .02, r, L, { axis: 'x', seg: r > .15 ? 14 : 8, col: q }); for (let i = 0; i < n; i++) if (r > .09) flange(K, -L / 2 + (i + .5) * w + r, y, cd + r + .02, r * 1.4, 'x'); }
    // 每跨一件小東西
    const Q = rng(b.x0 * 3.1 + b.z0 * 7.7 + s); for (let i = 0; i < n; i++) { const p = -L / 2 + (i + .5) * w, q = Q(); K.quad('decal', p, H * .55, .085, w * .7, H * .5, D.streak, { k: .8 }); if (R.k === 'core') { if (i % 2) { K.box('coat', p, 6.4, .14, 3.6, 2.1, .22, { col: DK, b: .03 }); K.box('neon', p, 6.4, .2, 3.3, 1.8, .06, { col: 0xc8380c, k: .8, b: 0 }); for (let j = 0; j < 9; j++) K.box('coat', p, 5.6 + j * .2, .28, 3.4, .13, .07, { col: 0x5a4e48, rx: .5, b: 0 }); } else { K.box('steel', p, 6.4, .3, 2.4, 1.6, .5, { col: 0x7a7068, b: .05 }); for (let j = 0; j < 7; j++) K.box('plain', p - .9 + j * .3, 6.4, .56, .1, 1.3, .02, { col: DK, b: 0 }); K.cyl('steel', p, 8.9, .34, .3, 3.6, { seg: 16, col: 0x7a7068 }); } }
      else if (R.k === 'cast') { K.box('coat', p, 4.1, .1, w - 1, 1.5, .1, { col: DK, b: .02 }); for (let j = 0; j < 6; j++) K.box('steel', p, 3.5 + j * .24, .18, w - 1.2, .16, .04, { col: 0x7a6a5c, rx: .55, b: 0 }); }
      else if (q < .5) { K.box('paint', p, 1.35, .24, .56, .8, .24, { col: 0x8a9494, b: .03 }); K.quad('mlit', p, 1.4, .365, .46, .46, MK.panel, { k: .85 }); both(e => K.cyl('steel', p + e * .16, (S.lh + 2.6) / 2 + .4, .2, .03, S.lh + .9, { seg: 6, col: LT })); } }
  }); K.cast = true;
}

/* ---------- 屋頂 ---------- */
export function forgeCeil(K, b) {
  const x = (b.x0 + b.x1) / 2, R = ROOMS.find(r => x > r.x0 && x < r.x1), y = R.h, L = R.x1 - R.x0, w = R.w * 2; K.cast = false;
  if (R.k === 'way' || R.k === 'exit') { // 通道：管排、電纜架、橫樑
    const n = round(L / 2.6); for (let i = 0; i <= n; i++) { K.at(R.x0 + .3 + (L - .6) * i / n, y, 0); K.box('coat', 0, -.16, 0, .22, .32, w - .4, { col: 0x454c50, b: 0 }); both(s => K.bar('coat', [0, -.3, s * 5.2], [0, -.9, s * 5.7], .1, { col: 0x454c50 })); }
    K.at(x, y, 0); [[-3.6, .3, SI, .7], [-2.7, .2, R.k === 'way' ? TE : RU, .62], [3.2, .42, 0x8b857e, .8]].forEach(([z, r, c, d]) => { K.cyl('steel', 0, -d, z, r, L, { axis: 'x', seg: 16, col: c }); for (let i = 0; i < L / 3.4; i++) { flange(K, -L / 2 + 1.4 + i * 3.4, -d, z, r * 1.25, 'x', GR); K.bar('steel', [-L / 2 + 2.6 + i * 3.4, 0, z], [-L / 2 + 2.6 + i * 3.4, -d, z], .03, { col: DK }); } });
    both(s => K.box('steel', 0, -.62, s * .34 + 1.2, L, .1, .03, { col: LT, b: 0 })); for (let i = 0; i < L / .7; i++) K.box('steel', -L / 2 + i * .7, -.66, 1.2, .05, .02, .68, { col: LT, b: 0 }); for (let i = 0; i < 5; i++) K.cyl('plain', 0, -.6, .96 + i * .12, .04, L, { axis: 'x', seg: 6, col: [DK, 0x9a4028, DK, 0x3a5a70, DK][i] }); K.cast = true; return;
  }
  const S = { cool: { t: 1.1, c: 0x54666e, st: 6.3 }, cast: { t: .75, c: 0x5a4c44, st: 5.3 }, core: { t: 1.5, c: 0x4a4240, st: 5.75 } }[R.k], n = round(L / S.st); for (let i = 0; i <= n; i++) { K.at(max(R.x0 + .5, min(R.x1 - .5, R.x0 + L * i / n)), 0, 0); truss(K, [0, y - .1, -R.w + .3], [0, y - .1, R.w - .3], S.t, S.c, R.k === 'core' ? .2 : .14); }
  for (let i = -3; i <= 3; i++) { K.at(x, y, i * R.w / 3.5); K.box('coat', 0, -.12, 0, L, .2, .12, { col: S.c, k: .8, b: 0 }); }
  const duct = (z, r, h, c, vents) => { K.at(x, h, z); K.cyl('steel', 0, 0, 0, r, L - .6, { axis: 'x', seg: 20, col: c }); const m = round(L / 3); for (let i = 0; i <= m; i++) { const p = -L / 2 + .4 + (L - .8) * i / m; K.ring('steel', p, 0, 0, r + .02, .035, { rx: 0, ry: H2, col: GR }); if (i % 2) both(s => K.bar('steel', [p, 0, s * r], [p, y - h - .1, s * r], .03, { col: DK })); if (vents && i % 3 === 1) { K.cyl('steel', p, -r - .22, 0, r * .5, .4, { rt: r * .36, seg: 14, col: c }); K.cyl('plain', p, -r - .42, 0, r * .46, .02, { seg: 14, col: DK }); } } }, tray = (z, h) => { K.at(x, h, z); both(s => K.box('steel', 0, 0, s * .34, L - .6, .1, .03, { col: LT, b: 0 })); for (let i = 0; i < L / .9; i++) K.box('steel', -L / 2 + .4 + i * .9, -.04, 0, .05, .02, .66, { col: LT, b: 0 }); for (let j = 0; j < 5; j++) K.cyl('plain', 0, .02, -.24 + j * .12, .045, L - .6, { axis: 'x', seg: 6, col: [DK, 0x9a4028, DK, 0x3a5a70, DK][j] }); };
  if (R.k === 'cool') { duct(-14.5, .5, 9.4, SI, 1); duct(14.5, .5, 9.4, SI, 1); tray(-2.6, 9.7); tray(2.6, 9.7);
    // 主水管：四個槽的進出水都接到這兩根，再往東送去爐心
    both(s => { for (const [z, r, h, c] of [[9.6, .34, 8.55, SI], [7.2, .24, 8.95, TE]]) { K.at(x, h, s * z); K.cyl('steel', 0, 0, 0, r, L - .3, { axis: 'x', seg: 20, col: c }); for (let i = 0; i < 8; i++) { const p = -L / 2 + 2 + i * 4.8; flange(K, p, 0, 0, r * 1.35, 'x'); K.bar('steel', [p + .8, 0, 0], [p + .8, 10.9 - h, 0], .05, { col: DK }); K.ring('steel', p + .8, 0, 0, r + .03, .03, { rx: 0, ry: H2, col: DK }); } } }); }
  if (R.k === 'cast') { duct(-12.6, .42, 6.9, 0x8b857e, 1); duct(12.6, .42, 6.9, 0x8b857e, 1); tray(-2.2, 7.1); tray(2.2, 7.1); }
  if (R.k === 'core') { duct(-22, .7, 14, 0x8b7a70, 1); duct(22, .7, 14, 0x8b7a70, 1); tray(-17.4, 13.6); tray(17.4, 13.6); }
  K.cast = true;
}

/* ---------- 門 ---------- */
function portal(K, lv, x, s, name) {
  K.at(x + s * .27, 0, 0, s * H2); both(q => { K.box('paint', q * 3.5, 2.1, .14, .9, 4.2, .5, { col: 0x5a5250, b: .04 }); K.box('coat', q * 3.5, 1.0, .41, .7, 1.6, .06, { col: YE, k: .9, b: .02 }); haz(K, q * 3.5, 1.0, .445, .66, 1.2); K.box('neon', q * 3.09, 2.1, .4, .05, 3.0, .04, { col: 0xffd8a0, k: 1.7, b: 0 }); K.cyl('steel', q * 3.62, 2.9, .44, .09, 1.6, { seg: 12, col: LT }); K.box('coat', q * 3.5, .12, .16, 1.1, .24, .66, { col: DK, b: .02 }); });
  K.box('paint', 0, 4.35, .14, 7.9, .9, .5, { col: 0x5a5250, b: .04 }); haz(K, 0, 3.98, .4, 6, .16); K.box('coat', 0, 4.72, .42, 5.6, 1.16, .2, { col: DK, b: .04 }); lit(K, name, 0, 4.72, .53, 5.3, 1.06); both(q => K.box('coat', q * 2.4, 5.4, .4, .1, .3, .1, { col: DK }));
}

/* ---------- 燈 ---------- */
function lamps(K, lv) {
  const C = []; K.cast = false; for (const [x, y, z, c, , , bare] of lv.level.lights) { if (bare) continue; const R = roomAt(x, z), t = R.h - y - (R.h > 7 ? .6 : 0); if (R.h < 7) { K.at(x, y, z); K.box('coat', 0, .12, 0, .34, .16, 2.4, { col: DK, b: .03 }); K.box('neon', 0, .03, 0, .24, .04, 2.2, { col: c, k: 2.1, b: 0 }); both(s => K.bar('steel', [0, .2, s * .9], [0, .8, s * .9], .03, { col: DK })); C.push([x, y, z, 2, 5, c, .05]); continue; }
    K.at(x, y, z); K.cyl('steel', 0, t / 2 + .5, 0, .025, t, { seg: 5, col: DK }); K.cyl('coat', 0, .46, 0, .16, .34, { rt: .1, seg: 12, col: DK }); K.cyl('steel', 0, .16, 0, .6, .34, { rt: .2, seg: 24, open: true, col: 0x6a7076 }); K.cyl('neon', 0, .02, 0, .48, .05, { seg: 24, col: c, k: 2.4 }); K.ring('coat', 0, 0, 0, .6, .03, { col: YE }); C.push([x, y, z, y > 9 ? 4.6 : 3, y, c, .07]); }
  K.cast = true; cones(lv, C);
}

/* ---------- 地溝、流槽、標線 ---------- */
const bars = (K, x, z, L, w, ax, step = .19) => { K.at(x, 0, z, ax ? 0 : H2); both(s => { K.box('coat', 0, -.02, s * (w / 2 + .06), L, .06, .14, { col: YE, k: .8, b: 0 }); K.box('coat', 0, -.26, s * (w / 2 - .02), L, .5, .04, { col: 0x3a302c, b: 0 }); }); const n = round(L / (K.hi ? step : step * 2)); for (let i = 0; i < n; i++) K.box('steel', -L / 2 + (i + .5) * L / n, -.035, 0, .05, .05, w, { col: 0x4a4440, b: 0 }); both(s => K.box('steel', 0, -.03, s * w * .2, L, .05, .04, { col: 0x5a5450, b: 0 })); };
function trenches(K, lv) {
  K.flat = true; K.cast = false; both(s => { bars(K, 47, s * 15, 19, 1.2, 0); bars(K, -27, s * 4.2, 34, .8, 1, .16); K.at(-27, 0, s * 4.2); K.box('neon', 0, -.36, 0, 34, .02, .8, { col: 0x1c8aa0, k: .9, b: 0 }); }); pools(lv, [[47, -.2, 15, 1.2, 19], [47, -.2, -15, 1.2, 19]]); K.flat = false; K.cast = true;
  // 地面標線
  const L = (x, z, w, d, n = 'yline', k = .8) => { K.at(x, .02, z); K.quad('decal', 0, 0, 0, max(w, d), min(w, d), D[n], { rx: -H2, ry: w >= d ? 0 : H2, k }); }, Q = (n, x, z, w, h, a = -H2, m = 'magdecal', S = MK) => { K.at(x, .022, z); K.quad(m, 0, 0, 0, w, h, S[n], { rx: -H2, ry: a, k: .32 }); };
  for (const b of lv.level.boxes) if (/^(machine|melter|quench|cast|line|tank|xform|ladle|jig|hx)$/.test(b.f || '')) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, w = b.x1 - b.x0 + .9, d = b.z1 - b.z0 + .9; both(s => { L(x, z + s * d / 2, w, .1); L(x + s * w / 2, z, .1, d); }); }
  for (const [x0, x1] of [[-71, -47], [71, 100]]) both(s => { for (let x = x0; x < x1; x += 4) L(x + 2, s * 2.3, 3.9, .12); }); for (const x of [-66, -57]) Q('walk', x, 0, 4, 1); for (const x of [-49, 73.6, 80.5, 87.5, 94]) Q('arrow', x, 0, 2.6, 1.3, 0); both(s => { for (let x = -43; x < -9; x += 4) L(x + 2, s * 3.2, 3.8, .1); });
  // 爐心前的警戒圈
  K.at(47, .021, 0); for (const [r, w, c] of [[8.6, .16, YE], [9.1, .05, 0xc8c0b8], [16.6, .12, 0xb8401c]]) K.geo('paint', new THREE.RingGeometry(r, r + w, 72).rotateX(-H2), 0, 0, 0, { col: c, k: .7 }); for (let i = 0; i < 24; i++) { const a = i * PI / 12; if (abs(sin(a)) > .97) continue; K.at(47 + cos(a) * 8.0, .021, sin(a) * 8.0, -a); K.box('paint', 0, 0, 0, .7, .004, .12, { col: YE, k: .7, b: 0 }); }
  const R = rng(9); for (const [n, x0, x1, w] of [[14, -44, -10, 20], [16, -6, 22, 16], [30, 27, 68, 24], [6, -70, -48, 4], [8, 72, 98, 4]]) for (let i = 0; i < n; i++) { K.at(x0 + R() * (x1 - x0), .018, (R() - .5) * 2 * w, R() * 6); const s = 1.2 + R() * 2.4; K.quad('decal', 0, 0, 0, s, s, D.stain, { rx: -H2, k: .8 }); }
}
/** 走道：冷卻槽頂的跨橋、核心室沿牆的檢修走道、爐頂的排氣管 */
function walkway(K, x, y, z, L, w, ax, sides) {
  K.at(x, y, z, ax ? 0 : H2); K.box('metal', 0, 0, 0, L, .06, w, { col: 0x8a9296, b: 0 }); both(s => K.box('coat', 0, -.1, s * w / 2, L, .24, .06, { col: YE, k: .85, b: 0 })); for (let i = 0; i <= L / 1.5; i++) K.box('coat', -L / 2 + i * 1.5, -.1, 0, .08, .16, w, { col: ST, b: 0 });
  for (const s of sides) { for (const h of [.5, 1.02]) K.cyl('steel', 0, h, s * w / 2, h > 1 ? .028 : .018, L, { axis: 'x', seg: 6, col: YE }); const n = round(L / 1.5); for (let i = 0; i <= n; i++) K.box('steel', -L / 2 + .03 + (L - .06) * i / n, .52, s * w / 2, .04, 1.02, .04, { col: YE, b: 0 }); }
}
function walks(K, lv) {
  K.cast = false; both(s => { walkway(K, -27.5, 5.86, s * 8, 12.6, 1.3, 1, [1, -1]); K.at(-27.5, 5.5, s * 8); both(q => { K.box('coat', 0, 0, q * .5, 12.6, .34, .14, { col: ST, b: 0 }); }); });
  both(s => { const x0 = s < 0 ? 37.4 : 39.4, x1 = 57, L = x1 - x0, x = (x0 + x1) / 2, z = s * 25.9; walkway(K, x, 5, z, L, 1.5, 1, [-s]); for (let i = 0; i <= 5; i++) { const p = x0 + .4 + (L - .8) * i / 5; K.at(p, 0, 0); K.bar('coat', [0, 4.8, s * 26.7], [0, 4.8, s * 25.1], .16, { col: ST }); K.bar('coat', [0, 3.3, s * 26.65], [0, 4.7, s * 25.3], .13, { col: ST }); } K.at(x0 + 1, 0, 0); });
  // 爐頂接到南北牆的排氣管，掛在桁架上
  both(s => { for (const x of [43.6, 50.4]) { K.zone(47); K.tube('steel', [[47 + (x - 47) * .8, 11.6, s * 3.2], [x, 12.5, s * 5.4], [x, 12.7, s * 8], [x, 12.7, s * 16], [x, 12.7, s * 26.6]], .46, { col: 0x7c7672, n: 26 }); for (const z of [9, 14, 19, 24]) { K.at(x, 12.7, s * z); K.ring('steel', 0, 0, 0, .5, .04, { rx: 0, col: GR }); both(q => K.bar('steel', [q * .5, 0, 0], [q * .5, 2.6, 0], .04, { col: DK })); } } });
  // 地上的線槽蓋板：爐子接到泵與電源
  for (const [x0, x1] of [[35.4, 41.4], [52.6, 58.9]]) both(s => { const z0 = s * 4.4, z1 = s * 10, x = x0 < 40 ? x0 + 1.2 : x1 - 1.2; for (const [cx, cz, w, d] of [[(x + (x0 < 40 ? 41.4 : 52.6)) / 2, z0, abs((x0 < 40 ? 41.4 : 52.6) - x) + .8, .8], [x, (z0 + z1) / 2, .8, abs(z1 - z0) + .8], [x0 < 40 ? (x + 35.4) / 2 : (x + 58.9) / 2, z1, 1.6, .8]]) { K.at(cx, .012, cz); K.box('metal', 0, 0, 0, w, .02, d, { col: 0x6a7276, b: 0 }); both(q => w > d ? K.box('coat', 0, .004, q * d / 2, w, .022, .05, { col: YE, k: .8, b: 0 }) : K.box('coat', q * w / 2, .004, 0, .05, .022, d, { col: YE, k: .8, b: 0 })); } }); K.cast = true;
}
/** 流槽：熔煉爐的鐵水沿著耐火磚槽流到澆鑄站 */
function launders(K, lv) {
  const P = []; both(s => { const x = -.6, z0 = s * 14.1, z1 = s * 9.3, L = abs(z0 - z1), z = (z0 + z1) / 2; K.at(x, 0, z); K.box('concrete', 0, 3.02, 0, .7, .14, L, { col: 0x7a6658 }); for (let i = 0; i < 6; i++) K.box('coat', 0, 2.95, -L / 2 + (i + .5) * L / 6, .9, .12, .12, { col: ST }); both(q => { K.box('concrete', q * .3, 3.16, 0, .12, .28, L, { col: 0x7a6658 }); K.box('coat', q * .38, 3.1, 0, .05, .34, L, { col: ST }); }); P.push([x, 3.2, z, .46, L]); both(q => { K.box('coat', q * .5, 1.5, 0, .14, 3, .14, { col: RU }); K.box('coat', q * .5, .05, 0, .34, .1, .34, { col: DK }); }); K.box('coat', 0, 2.9, 0, 1.2, .12, .16, { col: RU });
    // 爐口到流槽的彎嘴
    K.at(0, 0, s * 14.3); K.box('concrete', .5, 2.92, s * .1, 2.2, .14, .6, { col: 0x7a6658, rz: -.1 }); both(q => K.box('concrete', .5, 3.04, s * .1 + q * .26, 2.2, .24, .1, { col: 0x7a6658, rz: -.1 })); }); pools(lv, P);
}
/** 單軌吊車：小鋼水包繞著鑄造線送鐵水 */
function monorail(K, lv) {
  const X0 = -6, X1 = 22, Z = 4.5, r = Z, Y = 6.3, sx = X1 - X0 - 2 * r, LEN = 2 * sx + 2 * PI * r, at = s => { s = (s % LEN + LEN) % LEN; if (s < sx) return [X0 + r + s, -Z]; s -= sx; if (s < PI * r) return [X1 - r + sin(s / r) * r, -cos(s / r) * r]; s -= PI * r; if (s < sx) return [X1 - r - s, Z]; s -= sx; return [X0 + r - sin(s / r) * r, cos(s / r) * r]; };
  K.cast = false; const n = 64; for (let i = 0; i < n; i++) { const a = at(i * LEN / n), b = at((i + 1) * LEN / n); K.zone(0); K.bar('coat', [a[0], Y, a[1]], [b[0], Y, b[1]], .13, { h: .2, col: YE, k: .85 }); if (i % 6 === 0) { K.bar('steel', [a[0], Y, a[1]], [a[0], 7.9, a[1]], .06, { col: DK }); } } K.cast = true;
  const lad = sub1(lv, k => { k.cyl('coat', 0, -.14, 0, .1, .2, { axis: 'z', seg: 12, col: DK }); k.box('paint', 0, -.34, 0, .3, .24, .36, { col: YE }); both(s => { k.bar('steel', [0, -.4, 0], [0, -.76, s * .42], .05, { col: LT }); k.box('steel', 0, -1.0, s * .43, .08, .5, .05, { col: LT }); }); k.cyl('coat', 0, -1.3, 0, .3, .7, { rt: .4, seg: 18, col: 0x5a4a42 }); for (const y of [-1.5, -1.12]) k.ring('steel', 0, y, 0, .37, .03, { col: 0x8a7a70 }); k.cyl('neon', 0, -1.0, 0, .34, .02, { seg: 18, col: 0xff8a2a, k: 2.2 }); });
  const N = lv.mobile ? 6 : 12; flock(lv, lad, N, (i, t, m) => { const a = at(i * LEN / N + t * .7); return m.makeRotationY(sin(t + i) * .06).setPosition(a[0], Y, a[1]); });
}
/** 核心室的天車：吊著一包鐵水來回走 */
function crane(K, lv) {
  K.cast = false; both(s => { K.at(47, 13.4, s * 25.9); K.box('coat', 0, 0, 0, 45, .12, .5, { col: YE, k: .85, b: 0 }); K.box('coat', 0, -.35, 0, 45, .6, .14, { col: ST, b: 0 }); K.box('coat', 0, -.68, 0, 45, .08, .44, { col: ST, b: 0 }); }); K.cast = true;
  const g = new THREE.Group(), tr = new THREE.Group(); g.add(sub1(lv, k => { both(s => { k.box('paint', s * .8, 0, 0, .4, .9, 50, { col: YE, b: 0 }); k.box('paint', 0, -.1, s * 25.7, 3, .5, .5, { col: YE }); }); for (let i = 0; i < 12; i++) k.box('coat', 0, -.3, -22 + i * 4, 1.4, .1, .1, { col: DK }); both(s => k.quad('decal', s * 1.01, 0, 0, 6, .6, D.hazard, { ry: s * H2 })); }));
  tr.add(sub1(lv, k => { k.box('paint', 0, .7, 0, 2.2, .5, 1.6, { col: 0x59636c, b: .05 }); k.cyl('steel', 0, 1.1, 0, .3, 1.2, { axis: 'z', seg: 18, col: DK }); both(s => both(q => k.cyl('steel', s * .3, -1.5, q * .2, .025, 4, { seg: 5, col: DK }))); k.box('paint', 0, -3.6, 0, .9, .6, .5, { col: YE, b: .06 }); both(s => { k.bar('coat', [0, -3.9, 0], [0, -4.5, s * 1.15], .12, { col: DK }); k.box('coat', 0, -5.2, s * 1.18, .3, 1.5, .12, { col: DK }); }); k.cyl('coat', 0, -5.7, 0, .86, 1.7, { rt: 1.04, seg: 28, col: 0x5a4a42 }); for (const y of [-6.2, -5.5, -4.95]) k.ring('steel', 0, y, 0, .92 + (y + 6.2) * .1, .05, { col: 0x8a7a70 }); k.cyl('neon', 0, -4.98, 0, .92, .02, { seg: 26, col: 0xff8a2a, k: 2.2 }); }));
  g.add(tr); lv.g.add(g); lv.anim.push(t => { g.position.set(33 + sin(t * .09) * 5, 13.9, 0); tr.position.z = sin(t * .06 + 1) * 13; tr.rotation.z = sin(t * 1.1) * .008; });
}

/** 出口通道：逐層閘門框、跑馬燈、破管的蒸氣 */
function exitWay(K, lv) {
  for (const x of [74.6, 81, 87.6, 94.4]) { K.at(x, 0, 0, H2); both(s => { K.box('paint', s * 5.5, 2.9, 0, .7, 5.8, .5, { col: 0x5a4a46, b: .04 }); haz(K, s * 5.14, 1.4, 0, .46, 2.2, { ry: -s * H2 }); K.bar('paint', [s * 5.3, 4.2, 0], [s * 3.9, 5.5, 0], .3, { col: 0x5a4a46 }); both(q => K.box('neon', s * 5.3, 3.3, q * .26, .06, 1.4, .02, { col: 0xff3a22, k: 1.8, b: 0 })); }); K.box('paint', 0, 5.6, 0, 11, .6, .6, { col: 0x5a4a46, b: .04 }); haz(K, 0, 5.5, .306, 7, .22); haz(K, 0, 5.5, -.306, 7, .22, { ry: PI }); K.box('coat', 0, 4.9, 0, 3.0, .7, .12, { col: DK, b: .03 }); both(q => lit(K, 'exit', 0, 4.9, q * .066, 2.8, .56, { ry: ry(q) })); both(q => K.box('steel', q * 1.2, 5.3, 0, .05, .2, .05, { col: DK })); }
  runner(lv, [[71, 100.6, .024, 2.6], [71, 100.6, .024, -2.6], [71, 105, 2.35, 5.62, .06, 1], [71, 105, 2.35, -5.62, .06, 1]]); for (const [x, z] of [[78, 4.9], [78, -4.9], [91, 4.9], [91, -4.9], [99.4, 4.6], [99.4, -4.6]]) beacon(lv, x, 4.1, z, 0xff3a22);
  puffs(lv, [[79.4, 4.7, -3.4, .9, -2.2, .7], [89.8, 5.0, 3.2, .8, -2.4, .7], [97, .1, -5, .8, 2, .6]], [.6, .5, .46]);
}
/** 牆上的看板、告示與地上的小東西 */
function details(K, lv) {
  const board = (n, x, y, z, a, w, h, m = 'flit', S = FK) => { K.at(x, y, z, a); K.box('coat', 0, 0, -.05, w + .16, h + .16, .1, { col: DK, b: .03 }); K.quad(m, 0, 0, .006, w, h, S[n]); };
  board('water', -62.4, 2.9, -5.6, 0, 2.2, .55, 'fdec'); board('slogan', -58, 3.2, 5.6, PI, 3.6, 1.2); board('temp', -68.6, 2.7, -5.6, 0, 2, 1); board('flow', -50.4, 3.0, 5.6, PI, 2, 1);
  board('flow', -8.7, 6.2, -9, -H2, 5, 2.5); board('temp', -8.7, 6.2, 9, -H2, 5, 2.5); board('water', -45.6, 4.4, 9, H2, 4, 1); board('cold', -45.6, 4.4, -9, H2, 4, 1); board('slogan', -31, 6.4, -22.5, 0, 6, 2); board('water', -31, 6.4, 22.5, PI, 5, 1.25);
  board('slogan', 8, 4.3, -17.5, 0, 6, 2); board('prod', 23.6, 5.4, -8, -H2, 3.6, 1.8); board('prod', 8, 4.3, 17.5, PI, 3.6, 1.8); board('splash', -7.6, 4.2, 9, H2, 3, .75);
  board('ecg', 24.9, 6.6, -10, H2, 6, 3); board('temp', 24.9, 6.6, 10, H2, 6, 3); board('ecg', 69.1, 6.6, 10, -H2, 6, 3); board('slogan', 69.1, 6.6, -10, -H2, 7.2, 2.4); board('proto', 33.3, 4.2, 26.1, PI, 6, 1.2); board('liquid', 52, 3.4, -26.1, 0, 3, .75);
  // 第六號站過的地方：地上的刻字、拆下來的面罩
  K.at(37.6, .023, 3.4, -.5); K.quad('fdec', 0, 0, 0, 1.2, .6, FK.p6, { rx: -H2, ry: -H2, k: .6 });
  const cone = (x, z) => { K.at(x, 0, z); K.box('plain', 0, .02, 0, .36, .04, .36, { col: 0x2a2a2c }); K.cyl('paint', 0, .3, 0, .14, .54, { rt: .03, seg: 14, col: 0xe8601c }); K.cyl('paint', 0, .34, 0, .108, .1, { rt: .086, seg: 14, col: 0xf0ece4 }); }, barrel = (x, z, c) => { K.at(x, 0, z, x); K.cyl('paint', 0, .44, 0, .29, .86, { seg: 20, col: c }); for (const y of [.03, .3, .6, .86]) K.ring('paint', 0, y, 0, .295, .018, { col: c }); K.cyl('steel', .12, .89, .08, .04, .03, { seg: 10, col: LT }); K.quad('magdecal', 0, .46, .296, .26, .26, MK.flame); }, ext = (x, z, a) => { K.at(x, 1.2, z, a); K.box('coat', 0, 0, -.1, .3, .7, .05, { col: DK }); K.cyl('paint', 0, -.02, .04, .1, .5, { seg: 14, col: 0xc02818 }); K.ball('paint', 0, .24, .04, .1, { col: 0xc02818 }); K.cyl('coat', 0, .34, .04, .03, .1, { seg: 8, col: DK }); K.tube('plain', [[0, .34, .06], [.14, .26, .1], [.13, 0, .12]], .016, { col: DK }); };
  for (const [x, z] of [[-54.6, 1.8], [-33, -13.6], [-22, 10.6], [-3, -11.2], [20.4, 10.8], [30, -7.4], [30.2, 7.2], [57.8, -7.4], [58, 7.6], [48.6, 20.6], [45.4, -20.4], [75.4, 3.6], [90.2, 1.6]]) cone(x, z);
  for (const [x, z, c] of [[-44.9, 3.9, TE], [-44.9, 4.6, TE], [-9.2, -4.2, 0x3a5a70], [-7.3, 5, RU], [-7.3, 5.7, 0x6a5a3a], [23, -3.9, RU], [25.2, 5, 0xa8401c], [25.2, 5.7, 0xa8401c], [25, -5, 0x3a5a70], [68.9, 5.2, 0xa8401c], [68.9, -5.6, 0x3a5a70], [40.4, -25.9 + .5, 0xa8401c], [84.4, -5.3, 0xa8401c], [85.1, -5.4, 0x3a5a70]]) barrel(x, z, c);
  ext(-45.62, -4.6, H2); ext(-8.38, 4.6, -H2); ext(-7.62, -4.6, H2); ext(23.62, 4.6, -H2); ext(24.38, 4.6, H2); ext(69.62, -4.6, -H2); ext(70.38, 4.6, H2);
  for (const [x, z, a] of [[-23, -19.6, 0], [-31, 19.6, PI], [6.6, -13.4, H2], [19.4, -17, 0], [44, 24, PI], [56.4, 12, -H2], [38, -9, H2]]) { K.at(x, 0, z, a); panelbox(K, 0, 0); }
  // 散落的零件：澆壞的一箱
  K.at(20.6, 0, -8.6, .3); K.box('coat', 0, .3, 0, 1.3, .6, .9, { col: RU }); K.box('plain', 0, .585, 0, 1.2, .04, .8, { col: 0x14110f }); for (let i = 0; i < 4; i++) put(K, lv, ['armL', 'legR', 'armR', 'legL'][i], -.45 + i * .3, .72, 0, { rx: -H2, ry: i * .3 - .4, c: true, stage: 1 });
  // 核心閥的底座與接到牆邊的管
  for (const [x, z, a] of [[27, -8, PI], [67, 8, 0], [52, -21, H2]]) { K.at(x, 0, z, a); K.cyl('steel', 0, .1, 0, .36, .2, { seg: 22, col: ST }); flange(K, 0, .2, 0, .4); const L = a === H2 ? 5 : 2.4; K.cyl('steel', L / 2, .12, 0, .12, L, { axis: 'x', seg: 14, col: TE }); flange(K, 1.1, .12, 0, .19, 'x'); }
}

export function dressForge(K, lv) {
  // 隔兩個房間以上又不在門的直線上，就整區不畫
  let Z = null; lv.anim.push((t, dt, cam) => { if (!Z) { Z = {}; lv.g.traverse(o => { const m = /^kit .*?([0-4])c?$/.exec(o.name || ''); if (m) (Z[m[1]] ||= []).push(o); }); } const i = ROOMS.findIndex(r => cam.x < r.x1), me = i < 0 ? 4 : i; for (const k in Z) { const d = abs(k - me), on = d < 2 ? true : d === 2 && abs(cam.z) < 6; for (const o of Z[k]) if (o.visible !== on) o.visible = on; } });
  lv.softTex ||= radial(); K.numUV = D.n7;
  [[-46, 'cool'], [-8, 'cast'], [24, 'core'], [70, 'exit']].forEach(([x, n], i) => { portal(K, lv, x, -1, n); portal(K, lv, x, 1, ['exit', 'cool', 'cast', 'core'][i]); });
  lamps(K, lv); walks(K, lv); trenches(K, lv); launders(K, lv); monorail(K, lv); crane(K, lv); exitWay(K, lv); details(K, lv);
  // 入口的隔離門
  K.at(-71.74, 0, 0, H2); both(s => { K.box('paint', s * 1.3, 1.9, .1, 2.5, 3.8, .2, { col: 0x5a6a70, b: .04 }); for (let j = 0; j < 4; j++) K.box('paint', s * 1.3, .6 + j * .9, .22, 2.1, .6, .06, { col: 0x74848a, b: .02 }); K.box('coat', s * 2.9, 2.1, .14, .6, 4.2, .4, { col: DK, b: .04 }); }); K.box('coat', 0, 4.2, .14, 6.4, .7, .4, { col: DK, b: .04 }); haz(K, 0, 4.2, .35, 5.8, .3); K.box('neon', 0, 1.9, .24, .04, 3.6, .02, { col: 0xff4a2a, k: 1.6, b: 0 });
  // 風浴門：進冷卻大廳前吹掉灰塵
  K.at(-57.6, 0, 0, H2); both(s => { K.box('paint', s * 5.3, 2.7, 0, 1.0, 5.4, 1.4, { col: 0x9aa8ac, b: .05 }); for (let j = 0; j < 7; j++) both(q => K.cyl('steel', s * 4.78, .8 + j * .5, q * .4, .07, .08, { axis: 'x', seg: 10, col: DK })); K.box('neon', s * 4.79, 2.3, 0, .02, 3.6, .07, { col: 0x8fe8ff, k: 1.6, b: 0 }); }); K.box('paint', 0, 5.0, 0, 11, .8, 1.4, { col: 0x9aa8ac, b: .05 }); K.box('neon', 0, 4.59, 0, 8, .02, .1, { col: 0x8fe8ff, k: 1.5, b: 0 });
  // 空氣
  const n0 = lv.g.children.length; cinders(lv); const cin = lv.g.children[n0]; if (cin) lv.anim.push((t, dt, cam) => { cin.visible = cam.x > 24; }); dust(lv, 0xffe0c8, .22); mist(lv, -45, -22, -9, 22, .14, 0x9fd0e0, .13);
  puffs(lv, lv.vapor || []); sparks(lv, [[2.6, 2.6, -8.6], [14, 1.6, 15.4], [60, 2.9, 10], [92, 4.6, 5]], 0xffb060);
  for (const z of [-16, 16]) fan(lv, 69.3, 11.6, z, -H2, 1.5, 2.2); both(s => fan(lv, -45.6, 7.6, s * 16, H2, 1.2, 2.6));
  for (const [x, y, z, c] of [[24.9, 5.9, 3.4, 0xffa020], [24.9, 5.9, -3.4, 0xffa020], [69.1, 5.9, 3.4, 0xffa020], [69.1, 5.9, -3.4, 0xffa020], [-7.4, 5.9, 3.4, 0xffa020], [2, 4.2, -17.2, 0xffa020], [2, 4.2, 17.2, 0xffa020]]) beacon(lv, x, y, z, c);
}
