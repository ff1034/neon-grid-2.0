// 第 3 章「冠軍之夜」的場景：選手通道、競技場、後台、貨運碼頭。碰撞仍以關卡方塊為準，這裡只加外觀
import * as THREE from 'three';
import { DECAL as D } from './kit.js';
import { both, rng, haz, truss, fl } from './grid.js';
import { cones, dust, mist, fan, beacon, sparks } from './scenic.js';
import { container } from './props.js';
import { wp } from './coastprops.js';
import { CT } from './arenactl.js';
import { drape } from './arenagear.js';
import { ART as A, screen, ribbon, ledFloor, movers, crowd, flashes, confetti, cityGate } from './arenafx.js';
const { PI, abs, floor, max, min, round, sin, cos } = Math, H2 = PI / 2, YE = 0xc9981c, DK = 0x14171d, LT = 0x9aa3ab, PK = 0xff4fa8, CY = 0x3ad0ff, PU = 0xb06bff;
const ROOMS = [['a', -60, -5, -36, 5, 5], ['b', -36, -30, 36, 30, 20], ['c', 36, -20, 66, 20, 6], ['d', 66, -28, 112, 28, 14]], roomAt = (x, z) => ROOMS.find(r => x > r[1] && x < r[3] && z > r[2] && z < r[4]);
const afl = (K, x, z, w, d, uv, o = {}) => fl(K, x, z, w, d, uv, { ...o, mat: 'artdecal' });

// 牆上有標語的位置：錶箱、消防箱、配電箱不可以裝在這裡 [x, z, 半寬]
const SIGNS = [[50, 7.6, 3], [36, 12, 1.9], [36, -8.4, 2], [66, 0, 1.6], [66, 2.2, 1.2], [66, 17, 1.1], [50, -8.6, 1.1], [50, -5.4, 1.7], [66, -10, 1.6], [66, 10.5, 1.6]], signAt = (K, x, m = 0) => { const [X, , Z] = wp(K, x, 0, 0); return SIGNS.some(([a, c, r]) => abs(X - a) < .6 && abs(Z - c) < r + m); };
export function arenaWall(K, b, lv) {
  const w = b.x1 - b.x0, d = b.z1 - b.z0, H = b.y1 - b.y0, ax = w > d, L = ax ? w : d, T = ax ? d : w, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, low = b.y0 < .1;
  both(s => {
    const rm = roomAt(cx + (ax ? 0 : s * (T / 2 + .3)), cz + (ax ? s * (T / 2 + .3) : 0)); if (!rm) return; const R = rng(b.x0 * 3.1 + b.z0 * 7.7 + b.y0 + s), ry = ax ? (s > 0 ? 0 : PI) : s * H2, k = rm[0], top = min(H, rm[5] - b.y0); K.at(cx + (ax ? 0 : s * T / 2), b.y0, cz + (ax ? s * T / 2 : 0), ry); if (top < .2) return;   // 之後 +z 是離開牆面的方向
    if (low && L > .6 && k !== 'b') { K.quad('decal', 0, .5, .008, L, 1, D.edge, { rz: PI }); K.quad('decal', 0, .012, .5, L, 1, D.edge, { rx: -H2 }); }
    if (k === 'a') {
      K.box('plain', 0, top / 2, .02, L, top, .04, { col: 0x1b1e27, b: 0 }); if (low) K.box('steel', 0, .09, .05, L, .18, .1, { col: 0x59606c, b: 0 }); if (L < 3) return; const n = round(L / 4); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n; K.box('plain', x, 2.55, .055, L / n - .5, 4.3, .05, { col: 0x2b3040, b: .02 }); for (let q = 0; q < 9; q++) K.box('plain', x, .62 + q * .1, .085, L / n - .8, .035, .02, { col: 0x0c0e13, b: 0 }); }
    }
    if (k === 'b') {
      const side = ax ? (b.z0 > 0 ? PK : CY) : b.x0 > 0 ? PK : CY; K.box('plain', 0, top / 2, .015, L, top, .03, { col: 0x15171f, b: 0 }); const n = max(1, round(L / 3));
      if (low) { K.box('coat', 0, .22, .1, L, .44, .2, { col: 0x22252f, b: 0 }); K.box('neon', 0, .46, .19, L, .025, .02, { col: side, k: 1.4, b: 0 }); if (L > 1) for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n, q = L / n; K.box('paint', x, 2.95, .07, q - .1, 1.9, .1, { col: 0x2a2e3c, b: .03 }); for (let m = 0; m < 3; m++) K.box('plain', x, 2.5 + m * .45, .125, q * .74, .16, .02, { col: 0x0d0f14, b: 0 }); both(p => K.cyl('steel', x + p * (q / 2 - .16), 3.72, .125, .03, .03, { axis: 'z', seg: 6, col: LT })); } K.box('coat', 0, 1.9, .12, L, .1, .24, { col: 0x343948, b: 0 }); K.box('coat', 0, .56, .12, L, .1, .24, { col: 0x343948, b: 0 }); }
      const y = 4.62 - b.y0; if (y > 0) { K.box('coat', 0, y, .1, L, .5, .2, { col: 0x343948, b: 0 }); K.box('neon', 0, y - .27, .15, L, .04, .06, { col: side, k: 2, b: 0 }); }
    }
    if (k === 'c') {
      K.box('block', 0, top / 2, .015, L, top, .03, { col: 0xb4bcc2, b: 0 }); if (low) { K.box('paint', 0, .62, .034, L, 1.24, .012, { col: 0x3b4a5c, b: 0 }); K.box('coat', 0, 1.27, .036, L, .07, .012, { col: PK, k: .8, b: 0 }); K.box('coat', 0, .08, .04, L, .16, .06, { col: DK, b: 0 }); }
      if (L < 2) return; for (const [y, r, c] of [[top - .55, .08, 0x8a7048], [top - .78, .05, 0x59707c]]) if (y > 3.6 - b.y0) K.cyl('steel', 0, y, .05 + r, r, L, { axis: 'x', seg: 8, col: c });
      if (low) for (let i = 0; i < L / 4; i++) { const x = (R() - .5) * (L - 1.6), q = R(); if (q < .55 && signAt(K, x, .3)) continue; if (q < .3) { K.box('coat', x, 1.75, .1, .5, .7, .16, { col: 0x8f969c }); K.quad('decal', x, 1.75, .185, .44, .3, D.gauge); K.cyl('steel', x, (2.1 + top) / 2, .07, .025, top - 2.1, { seg: 6 }); } else if (q < .55) { K.box('coat', x, 1.5, .1, .3, .62, .16, { col: 0xb03028, b: .03 }); } else K.quad('decal', x, 2.9, .034, 1.1, 2.6, R() < .5 ? D.leak : D.streak); }
    }
    if (k === 'd') { if (b.x0 > 111) return;
      K.box('concrete', 0, min(1.5, top) / 2, .04, L, min(1.5, top), .08, { col: 0xb8b8b4, b: 0 }); if (low) haz(K, 0, 1.62, .06, L, .24); if (top > 2) K.box('rib', 0, (1.8 + top) / 2, .03, L, top - 1.8, .06, { col: 0x56646e, b: 0 }); if (L < 3) return; const n = max(1, round(L / 6)); for (let i = 0; i <= n; i++) { const x = -L / 2 + .35 + (L - .7) * i / n; both(q => K.box('coat', x + q * .22, top / 2, .22, .05, top, .44, { col: 0x3c464e, b: 0 })); K.box('coat', x, top / 2, .22, .44, top, .05, { col: 0x303940, b: 0 }); K.quad('decal', x, 1.1, .45, .5, 1.9, D.leak); }
      for (const [y, h] of [[4.6, .22], [8.6, .22], [top - .3, .5]]) K.box('coat', 0, y, .2, L, h, .3, { col: 0x3c464e, b: 0 }); if (H > 6) for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n, q = R(); if (q < .4) { K.box('coat', x, 6.6, .1, 3, 2, .12, { col: 0x465058 }); K.quad('decal', x, 6.6, .165, 2.8, 1.86, D.louver); } else if (q < .75) { if (b.y0 > 1 && signAt(K, x, .9)) continue; K.box('coat', x, 2.6, .16, 1.7, 1.5, .22, { col: 0x59646b }); both(m => K.quad('decal', x + m * .41, 2.6, .273, .78, 1.4, D['swg' + (m > 0 ? 1 : 0)])); for (const p of [-.5, 0, .5]) K.cyl('steel', x + p, 3.95, .12, .05, 1.3, { seg: 7 }); } }
    }
  });
}
export function arenaCeil(K, b, lv) {
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, r = roomAt(cx, cz), y = b.y0, w = b.x1 - b.x0, d = b.z1 - b.z0; if (!r) return; K.cast = false; K.zone(cx); const k = r[0];
  if (k === 'b') { for (let i = 0; i <= 6; i++) truss(K, [-35.6 + i * 11.87, y - .1, -47.6], [-35.6 + i * 11.87, y - .1, 47.6], 2.2, 0x2c3140, .22); for (let i = 1; i < 10; i++) K.box('coat', 0, y - .12, -48 + i * 9.6, w, .2, .14, { col: 0x2c3140, b: 0 }); }
  if (k === 'd') { for (let i = 0; i <= 7; i++) truss(K, [b.x0 + .5 + (w - 1) * i / 7, y - .1, b.z0 + .4], [b.x0 + .5 + (w - 1) * i / 7, y - .1, b.z1 - .4], 1.4, 0x46525a, .17); for (const z of [-19, -7, 7, 19]) for (let i = 0; i < 6; i++) { K.box('coat', b.x0 + 5 + i * 7.4, y - 1.75, z, 1.9, .16, .6, { col: 0x2b3137 }); K.box('neon', b.x0 + 5 + i * 7.4, y - 1.85, z, 1.7, .04, .4, { col: 0xffe4c0, k: 1.7, b: 0 }); } }
  if (k === 'c') { for (let i = 0; i < 7; i++) K.box('coat', cx, y - .14, b.z0 + 1 + i * (d - 2) / 6, w, .28, .16, { col: 0x59636a, b: 0 }); K.box('steel', cx, y - .62, -9, w, .56, .9, { col: 0x9aa4aa }); for (let i = 0; i < w / 2.5; i++) K.box('steel', b.x0 + 1 + i * 2.5, y - .62, -9, .07, .62, .96, { col: 0x7a848a, b: 0 }); for (let i = 0; i < 5; i++) K.box('coat', b.x0 + 3.5 + i * 6, y - .96, -9, .8, .12, .5, { col: 0x59636a }); for (const z of [3, 13]) { K.box('steel', cx, y - .5, z, w, .04, .5, { col: 0x8b949a, b: 0 }); for (let i = 0; i < 5; i++) K.cyl('plain', cx, y - .44, z - .18 + i * .09, .04, w, { axis: 'x', seg: 6, col: [DK, 0x7a2e2a, DK, 0x2a4a6a, 0x8a7a2a][i] }); } }
  if (k === 'a') { for (let i = 0; i < 30; i++) K.box('plain', b.x0 + .5 + i * (w / 30), y - .3, 0, .09, .34, 9.4, { col: 0x10131a, b: 0 }); K.box('steel', cx, y - .22, 3.4, w, .3, .5, { col: 0x59606c }); }
  K.cast = true;
}

/* ---------- 選手通道 ---------- */
function tunnel(K, lv) {
  // 一圈一圈的燈框，走過去像心跳
  for (let i = 0; i < 6; i++) { const x = -57 + i * 3.9, c = i % 2 ? PK : CY; K.at(x, 0, 0); both(s => { K.box('coat', 0, 2.4, s * 4.6, .34, 4.8, .16, { col: 0x2b2f3b }); K.box('neon', 0, 2.4, s * 4.51, .07, 4.7, .02, { col: c, k: 1.9, b: 0 }); }); K.box('coat', 0, 4.74, 0, .34, .16, 9.1, { col: 0x2b2f3b }); K.box('neon', 0, 4.65, 0, .07, .02, 9, { col: c, k: 1.9, b: 0 }); }
  // 海報燈箱、贊助商背板、賽程表
  const box = (x, s, w, h, uv, y = 2.55) => { K.at(x, y, s * 4.74, s > 0 ? PI : 0); K.box('steel', 0, 0, .06, w + .16, h + .16, .12, { col: 0x7b8490 }); K.quad('artlit', 0, 0, .125, w, h, uv, { k: .95 }); };
  box(-55, 1, 1.9, 3.04, A.p7); box(-43.2, 1, 1.9, 3.04, A.pn); box(-43.2, -1, 2.1, 2.8, A.card); K.at(-59.72, 2.3, 0, H2); K.box('coat', 0, 0, .03, 7.4, 4, .06, { col: DK }); both(s => K.quad('artlit', s * 1.8, 0, .07, 3.6, 3.6, A.spon, { k: .75 })); for (let i = 0; i < 5; i++) { K.box('coat', -2.8 + i * 1.4, 2.15, .4, .3, .14, .2, { col: 0x2b3137 }); K.box('neon', -2.8 + i * 1.4, 2.07, .42, .22, .03, .12, { col: 0xfff0dc, k: 2, b: 0 }); }
  K.at(-47.2, 3.6, 4.74, PI); K.quad('artdecal', 0, .4, .1, 3, .75, A.fight);
  // 地上的引導燈與箭頭
  both(s => { K.at(-48, .012, s * 2.1); K.box('neon', 0, 0, 0, 23.4, .014, .05, { col: s > 0 ? PK : CY, k: 1.5, b: 0 }); }); afl(K, -52, 0, 4.4, 1.1, A.toStage, { a: -H2 }); afl(K, -40.6, 0, 3.2, 3.2, A.logo, { a: -H2, k: .7 }); for (let i = 0; i < 3; i++) fl(K, -47.5 + i * 2.2, 0, 1.5, .75, D.arrow, { col: 0xff8ac8 });
  // 出場拱門
  K.at(-36.32, 0, 0, -H2); both(s => { K.box('coat', s * 3.35, 2.1, .25, .5, 4.2, .5, { col: 0x343948, b: .03 }); for (let i = 0; i < 3; i++) K.box('neon', s * (3.2 + i * .15), 2.1, .505, .04, 4, .01, { col: i % 2 ? CY : PK, k: 2.1, b: 0 }); }); mist(lv, -44, -4.6, -30, 4.6, .14, 0xc8a8e8, .3);
}

/* ---------- 競技場 ---------- */
function stands(K, lv) {
  const rows = [], mb = lv.mobile; K.cast = false;
  both(s => {
    for (let i = 0; i < 6; i++) {
      const y = 5 + i * 1.5, z = 30.25 + i * 3; K.zone(0); K.box('concrete', 0, y + .22, s * (z + 2.25), 71.6, .44, 1.5, { col: 0x5a5d6c, b: 0 }); K.box('coat', 0, y - .05, s * (z + .03), 71.6, .1, .08, { col: 0x59607c, b: 0 }); K.box('neon', 0, y - .14, s * (z - .01), 71.6, .035, .02, { col: s > 0 ? PK : CY, k: .9, b: 0 });
      rows.push([-35, 35, y, s * (z + .95), -s, .62], [-35, 35, y + .44, s * (z + 2.4), -s, .62]);
      for (let a = 0; a < 6; a++) { const x = -30 + a * 12; for (let q = 0; q < 4; q++) K.box('concrete', x, y + .19 + q * .375, s * (z + 1.7 + q * .38), 1.1, .375, .5, { col: 0x74788a, b: 0 }); K.box('neon', x, y + .02, s * (z + .5), 1, .02, .04, { col: 0xffe6b0, k: 1.2, b: 0 }); K.box('neon', x, y + .46, s * (z + 1.6), 1, .02, .03, { col: 0xffe6b0, k: 1.2, b: 0 }); }
      if (!mb) for (let x = -35; x < 35; x += .62) { if (abs((x + 600) % 12 - 6) > 5.25) continue; K.box('plain', x, y + .72, s * (z + 1.32), .5, .56, .05, { col: i % 2 ? 0x3a2440 : 0x22344a, b: 0, rx: s * .12 }); }
    }
    // 看台前緣：玻璃欄板與扶手
    K.zone(0); K.box('steel', 0, 6.02, s * 30.05, 71.6, .06, .08, { col: LT, b: 0 }); for (let i = 0; i <= 36; i++) K.box('steel', -35.6 + i * 1.978, 5.5, s * 30.05, .05, 1.04, .05, { col: LT, b: 0 }); K.box('coat', 0, 5.06, s * 29.95, 71.6, .14, .5, { col: 0x343948, b: 0 });
    // 最上層：包廂的窗
    for (let i = 0; i < 6; i++) { const x = -29.8 + i * 11.92; K.at(x, 16.5, s * 47.95, s > 0 ? PI : 0); K.box('coat', 0, 0, .1, 11.4, 3.4, .2, { col: 0x2b2f3b, b: 0 }); K.quad('artlit', 0, 0, .21, 10.8, 2.8, A.win, { k: .8 }); K.box('coat', 0, -1.9, .7, 11.4, .3, 1.4, { col: 0x343948, b: 0 }); K.box('neon', 0, -1.98, 1.41, 11.4, .05, .02, { col: 0xffc890, k: 1.2, b: 0 }); }
  });
  K.cast = true; crowd(lv, rows); flashes(lv, mb ? 24 : 70);
}
function ends(K, lv) {
  // 東西兩面高牆：巨型螢幕、直幅海報、音響、燈柱
  both(s => {
    const f = s > 0 ? -H2 : H2, X = s * 35.78, c = s > 0 ? PK : CY; K.cast = false; K.at(X, 0, 0, f); for (let i = 0; i <= 16; i++) { const x = -47 + i * 5.875; K.box('coat', x, 12.5, .14, .3, 15, .28, { col: 0x2b3040, b: 0 }); if (abs(x) > 14) K.box('neon', x, 12.5, .29, .06, 14, .02, { col: i % 2 ? c : PU, k: .9, b: 0 }); } for (const y of [5.3, 8.6, 15.4, 19.4]) K.box('coat', 0, y, .2, 95, .26, .3, { col: 0x343948, b: 0 });
    for (let i = 0; i < 16; i++) { const x = -44.1 + i * 5.875; if (abs(x) < 14) continue; for (const y of [7, 12, 17.3]) K.box('plain', x, y, .06, 5, y === 12 ? 6 : 2.9, .06, { col: 0x191c26, b: 0 }); }
    K.box('coat', 0, 11.4, .3, 25.2, 7.9, .5, { col: 0x1b1e27, b: .05 }); for (const y of [7.25, 15.55]) K.box('neon', 0, y, .57, 25.4, .08, .04, { col: c, k: 2, b: 0 }); both(q => { K.box('neon', q * 12.75, 11.4, .57, .08, 8.2, .04, { col: c, k: 2, b: 0 });
      K.box('steel', q * 16.2, 11, .34, 4.3, 7.3, .1, { col: 0x59606c }); K.quad('artlit', q * 16.2, 11, .4, 4.1, 6.56, (q > 0) === (s > 0) ? A.p7 : A.pn, { k: .85 }); });
    screen(lv, X - s * .57, 11.4, 0, 24, 7.5, f, s > 0 ? 1 : 0, 1.1); ribbon(lv, X - s * .32, 6.2, 0, 60, 1, f, c, s, 1.5); K.cast = true;
  });
}
function rig(K, lv) {
  K.cast = false; K.zone(0); const Y = 15.6, C = 0x3a4052; for (const z of [-15, 15]) truss(K, [-23, Y, z], [23, Y, z], .9, C, .1); for (const x of [-23, 23]) truss(K, [x, Y, -15], [x, Y, 15], .9, C, .1); for (const z of [-15.8, 15.8]) truss(K, [-23, Y, z], [23, Y, z], .9, C, .1); for (const x of [-23, -8, 8, 23]) for (const z of [-15, 15]) K.cyl('steel', x, 17.6, z, .03, 4.4, { seg: 5, col: 0x59606c });
  for (let i = 0; i < 12; i++) for (const z of [-15.4, 15.4]) { const x = -21 + i * 3.8; K.box('coat', x, Y - 1.05, z, .34, .26, .34, { col: DK }); K.cyl('coat', x, Y - 1.4, z, .2, .5, { rt: .15, seg: 10, col: 0x1c2028 }); K.cyl('neon', x, Y - 1.66, z, .17, .02, { seg: 12, col: [PK, CY, PU, 0xfff0dc][i % 4], k: 2.2 }); }
  // 弧形吊掛音響
  for (const x of [-26.5, 26.5]) for (const z of [-17, 17]) { for (let i = 0; i < 9; i++) { const a = i * .055, sx = -Math.sign(x); K.box('plain', x + sx * i * i * .035, 16 - i * .52, z, .9, .46, 1.7, { col: 0x14161c, rz: -sx * a }); K.box('steel', x + sx * (i * i * .035 + .46), 16 - i * .52, z, .02, .38, 1.56, { col: 0x3b414c, b: 0, rz: -sx * a }); } K.cyl('steel', x, 17.9, z, .04, 3.6, { seg: 5 }); }
  // 中央四面螢幕
  K.at(0, 12.4, 0); K.box('coat', 0, 3.15, 0, 12.8, .5, 12.8, { col: 0x2b2f3b, b: .06 }); K.box('coat', 0, -3.15, 0, 12.8, .5, 12.8, { col: 0x2b2f3b, b: .06 }); K.box('plain', 0, 0, 0, 11.8, 6, 11.8, { col: 0x0a0b0f, b: 0 }); both(a => both(b => { K.box('coat', a * 6.1, 0, b * 6.1, .7, 6.4, .7, { col: 0x2b2f3b, b: .08 }); K.box('neon', a * 6.47, 0, b * 6.1, .02, 5.6, .1, { col: a > 0 ? PK : CY, k: 2, b: 0 }); K.box('neon', a * 6.1, 0, b * 6.47, .1, 5.6, .02, { col: a > 0 ? PK : CY, k: 2, b: 0 }); K.cyl('steel', a * 4.6, 5.3, b * 4.6, .06, 4, { seg: 6 }); }));
  for (let i = 0; i < 4; i++) { const a = i * H2, x = sin(a), z = cos(a); screen(lv, x * 6.02, 12.4, z * 6.02, 11.4, 5.7, a, i % 2, 1.2); ribbon(lv, x * 6.44, 9.25, z * 6.44, 12.6, .44, a, i % 2 ? PK : CY, 1.2); ribbon(lv, x * 6.44, 15.55, z * 6.44, 12.6, .44, a, i % 2 ? CY : PK, -1); }
  K.at(0, 8.98, 0); K.ring('neon', 0, 0, 0, 4.6, .09, { col: 0xfff0ff, k: 1.9 }); K.ring('neon', 0, 0, 0, 2.6, .05, { col: PU, k: 2 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; K.cyl('neon', cos(a) * 3.6, -.02, sin(a) * 3.6, .26, .05, { seg: 12, col: 0xfff4e4, k: 2 }); }
  K.at(0, 17.6, 0); K.ring('steel', 0, 0, 0, 4.4, .16, { col: 0x59606c }); K.cast = true;
  const c = [PK, CY, PU, 0xffd2e8], L = []; for (let i = 0; i < 6; i++) for (const z of [-15.4, 15.4]) L.push([-19.5 + i * 7.8, 14, z, c[(i + (z > 0 ? 1 : 0)) % 4], .5]); movers(lv, lv.mobile ? L.filter((_, i) => i % 3 === 0) : L);
}
function field(K, lv) {
  ledFloor(lv); for (const s of [1, -1]) { afl(K, s * 25.6, 0, 5, 5, A.logo, { a: s * H2, k: .5 }); ribbon(lv, 0, 1.23, s * 29.62, 71, 1.16, s > 0 ? PI : 0, s > 0 ? PK : CY, s * .8, 1.4); for (const q of [1, -1]) { ribbon(lv, s * 35.62, 1.23, q * 16.5, 26.6, 1.16, s > 0 ? -H2 : H2, s > 0 ? PK : CY, .8, 1.4); } }
  // 主舞台：側面燈板、發光邊、檯面標誌
  both(s => { ribbon(lv, 0, .95, s * 7.06, 13.4, 1.1, s > 0 ? 0 : PI, s > 0 ? PK : CY, 1.3, 1.6); K.at(0, 0, 0); K.box('neon', 0, 1.7, s * 7.05, 14, .05, .04, { col: 0xffffff, k: 1.6, b: 0 }); both(q => { K.at(s * 7.05, .95, q * 5, s > 0 ? H2 : -H2); K.box('coat', 0, 0, 0, 3.8, 1.5, .04, { col: 0x1b1e27 }); for (let i = 0; i < 6; i++) K.box('neon', -1.5 + i * .6, 0, .025, .05, 1.2, .01, { col: s > 0 ? PK : CY, k: 1.6, b: 0 }); K.at(s * 6.85, 1.8, q * 6.85); K.box('coat', 0, .02, 0, .5, .05, .5, { col: YE }); }); });
  fl(K, 0, 0, 6.4, 6.4, A.logo, { mat: 'artdecal', y: 1.815, a: -H2 }); K.at(0, 1.812, 0); for (const r of [3.7, 5.9]) K.geo('neon', new THREE.RingGeometry(r, r + .07, 64).rotateX(-H2), 0, 0, 0, { col: r < 4 ? PU : CY, k: 1.5 });
  // 看台下（空橋底）燈箱與器材
  both(s => { for (let i = 0; i < 5; i++) { K.at(-11.2 + i * 5.6, 3.3, s * 27); K.box('coat', 0, .02, 0, 2, .08, .3, { col: DK }); K.box('neon', 0, -.03, 0, 1.8, .03, .18, { col: s > 0 ? 0xff9ac8 : 0x9adcff, k: 1.7, b: 0 }); } both(q => { K.at(q * 13.7, 1.7, s * 25.3); K.box('coat', 0, 0, 0, .3, 3.4, .3, { col: 0x343948 }); K.at(q * 4.6, 1.7, s * 25.3); K.box('coat', 0, 0, 0, .3, 3.4, .3, { col: 0x343948 }); }); });
  // 轉播攝影機：沿圍牆頂上的軌道移動
  for (let i = 0; i < 4; i++) { const s = i < 2 ? 1 : -1, g = new THREE.Group(), mt = c => new THREE.MeshStandardMaterial({ color: c, metalness: .5, roughness: .45 }), a = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); }, dk = mt(0x1a1d24), gy = mt(0x59606c); a(.7, .16, .4, 0, .1, 0, gy); a(.12, .5, .12, 0, .4, 0, gy); a(.34, .36, .7, 0, .8, 0, dk); a(.22, .22, .3, 0, .8, -.5, dk); a(.05, .05, .02, .1, 1.02, .36, new THREE.MeshBasicMaterial({ color: 0xff2a3a })); g.position.set(0, 5.12, s * 29.86); g.rotation.y = s > 0 ? 0 : PI; lv.g.add(g); lv.anim.push(t => { g.position.x = (i % 2 ? 18 : -18) + sin(t * .22 + i * 2) * 13; }); }
  if (!lv.mobile) confetti(lv);
}

/* ---------- 後台 ---------- */
function backstage(K, lv) {
  const lamps = []; for (const [x, z] of [[41, -14], [41, -3], [41, 9], [47, -14], [47, -3], [47, 9], [54, -15], [54, 0], [54, 14], [62, -15], [62, 0], [62, 14]]) { K.at(x, 5.2, z); K.box('coat', 0, .07, 0, .36, .12, 2.5, { col: 0xc8ced2 }); both(s => K.cyl('neon', s * .09, -.01, 0, .03, 2.3, { axis: 'z', seg: 6, col: 0xf4f6ee, k: 1.9 })); both(s => K.cyl('steel', 0, .45, s, .012, .7, { seg: 4 })); lamps.push([x, 5.1, z, 1.8, 5, 0xe8ecdc, .045]); }
  // 導播牆：主畫面、預看、七格來源，附紅綠標示燈
  K.at(43, 3.12, 19.7, PI); K.box('coat', 0, 0, .1, 8.7, 3.1, .2, { col: DK, b: .03 }); for (const [y, h] of [[-1.62, .1], [1.62, .1]]) K.box('steel', 0, y, .14, 8.8, h, .3, { col: 0x3a4049 });
  const tv = (x, y, w, h, uv, tally) => { K.box('plain', x, y, .21, w + .08, h + .08, .06, { col: 0x07080a }); if (uv) K.quad('ctl', x, y, .243, w, h, uv); K.box('neon', x, y - h / 2 - .075, .25, .3, .035, .01, { col: tally || 0x2a3038, k: tally ? 2.2 : .6, b: 0 }); };
  tv(1.36, .62, 2.5, 1.36, null, 0xff2a2a); screen(lv, 41.64, 3.74, 19.7 - .246, 2.5, 1.36, PI, 0, 1.05); tv(-1.36, .62, 2.5, 1.36, CT.m1, 0x38e07a); both(s => { tv(s * 3.42, .97, 1.36, .68, CT[s > 0 ? 'm7' : 'm5']); tv(s * 3.42, .18, 1.36, .68, CT[s > 0 ? 'scope' : 'run']); }); [2, 0, 3, 4, 6].forEach((q, i) => tv(-3.3 + i * 1.65, -.84, 1.52, .78, CT['m' + q], q === 2 ? 0xffb030 : 0));
  K.quad('artlit', 1.1, 2.0, .12, 1.3, .6, A.air, { k: 1.2 }); K.box('coat', -1.1, 2.0, .06, 1.5, .64, .12, { col: DK }); K.quad('ctl', -1.1, 2.0, .125, 1.4, .56, CT.clock, { k: 1.2 });
  // 導播區：深色地毯、吸音棉、溫暖的工作燈
  K.at(43, .012, 17.4); K.box('cloth', 0, 0, 0, 9.6, .02, 4.9, { col: 0x23202c, b: 0 }); both(s => K.box('steel', 0, .006, s * 2.45, 9.6, .02, .05, { col: 0x59606c, b: 0 })); both(s => K.box('steel', s * 4.8, .006, 0, .05, .02, 4.9, { col: 0x59606c, b: 0 }));
  const foam = (x, z, ry, n, m) => { K.at(x, 0, z, ry); for (let i = 0; i < n; i++) for (let q = 0; q < m; q++) { const X = (i - (n - 1) / 2) * .62, Y = 1.75 + q * .62; K.box('cloth', X, Y, .03, .6, .6, .05, { col: (i + q) % 2 ? 0x2b2633 : 0x3a3046, b: 0 }); for (let r = 0; r < 5; r++) K.box('cloth', X + ((i + q) % 2 ? 0 : -.24 + r * .12), Y + ((i + q) % 2 ? -.24 + r * .12 : 0), .075, (i + q) % 2 ? .58 : .05, (i + q) % 2 ? .05 : .58, .05, { col: 0x453a54, b: 0 }); } }; foam(36.27, 16.8, H2, 5, 4); foam(49.73, 18.4, -H2, 3, 4);
  for (const x of [40.2, 43, 45.8]) { K.at(x, 4.5, 17.2); K.cyl('steel', 0, .8, 0, .012, 1.4, { seg: 5 }); K.cyl('coat', 0, 0, 0, .26, .22, { rt: .07, seg: 18, col: 0x2b2f38 }); K.cyl('neon', 0, -.1, 0, .16, .02, { seg: 14, col: 0xffd0a0, k: 1.9 }); lamps.push([x, 4.35, 17.2, 1.5, 4.2, 0xffc890, .07]); }
  // 化妝鏡：一圈燈泡
  for (const z of [6.2, 9.2]) { K.at(49.72, 1.75, z, -H2); K.box('coat', 0, 0, .04, 2.2, 1.5, .08, { col: 0x3a3032 }); K.quad('ctl', 0, 0, .085, 1.7, 1.1, CT.mir, { k: .85 }); for (let i = 0; i < 7; i++) both(s => K.ball('neon', -.9 + i * .3, s * .65, .12, .05, { seg: 8, col: 0xffe0b0, k: 1.8 })); both(s => { for (const y of [-.3, 0, .3]) K.ball('neon', s * .98, y, .12, .05, { seg: 8, col: 0xffe0b0, k: 1.8 }); }); K.box('wood', 0, -.9, .16, 2.3, .06, .3, { col: 0xb08a68 }); for (let i = 0; i < 5; i++) K.cyl('paint', -.7 + i * .3, -.8, .16, .035, .12 + (i % 2) * .06, { seg: 8, col: [PK, 0xf0e8e0, CY, 0x2b2f3b, YE][i] }); }
  // 標示、膠帶、走線
  K.at(36.3, 4.55, 12, H2); K.quad('artdecal', 0, -.8, .04, 4, 1, A.back); K.at(49.72, 3.6, -5, -H2); K.quad('artdecal', 0, 0, .04, 3.8, .95, A.quiet); K.at(65.72, 3.4, 0, -H2); K.quad('artdecal', 0, 0, .04, 5.4, 1.35, A.cargo); K.at(65.72, 2.3, 0, -H2); K.quad('decal', 0, 0, .04, 2.6, 1.3, D.arrow, { col: 0xffd27a });
  for (const [x, z] of [[42, 3], [45.5, -6], [54, 7], [58, -8.5], [61, 10]]) afl(K, x, z, .6, .6, A.tape); backstage2(K, lv); both(s => { K.at(51, .014, s * 1.55 + .5); K.box('neon', 0, 0, 0, 29, .012, .07, { col: 0xc8a030, k: .5, b: 0 }); }); fl(K, 55, .5, 2, 1, D.arrow, { col: 0xffe08a }); fl(K, 41, .5, 2, 1, D.arrow, { col: 0xffe08a });
  // 電纜兩端的地面接線盒
  for (const [x, z, a] of [[39.8, 18.6, 0], [37.2, -4, 0], [46, 18.8, 0], [64, 8, H2], [43, -17.6, 0], [49.5, -10.1, H2]]) { K.at(x, 0, z, a); K.box('plain', 0, .055, 0, .46, .11, .30, { col: 0x23282e, b: .02 }); K.box('steel', 0, .115, 0, .38, .012, .22, { col: 0x8a949a, b: .004 }); both(s => { K.box('coat', s * .235, .05, 0, .02, .07, .24, { col: YE, b: .004 }); both(q => K.cyl('steel', s * .165, .122, q * .085, .010, .008, { seg: 8, col: 0xd0d6da })); both(q => K.cyl('plain', s * .06, .05, q * .165, .036, .05, { axis: 'z', seg: 14, col: s > 0 ? 0xb82828 : DK })); }); K.box('neon', .13, .124, 0, .03, .006, .015, { col: 0x40ff90, k: 1.4, b: 0 }); }
  for (const P of [[[39.8, .03, 18.6], [40, .03, 8], [37.2, .03, -4]], [[46, .03, 18.8], [47.4, .03, 14.6], [50, .03, 14.4], [51.6, .03, 13.6], [56, .03, 9.4], [64, .03, 8]], [[43, .03, -17.6], [44.6, .03, -13.6], [48.6, .03, -10.2], [49.4, .03, -10.1]]]) { K.zone(P[0][0]); K.tube('plain', P, .035, { col: DK, n: 26 }); K.tube('plain', P.map(([x, y, z]) => [x + .12, y, z + .1]), .025, { col: 0x7a2e2a, n: 26 }); }
  for (const x of [39.2, 53]) { K.at(x, .05, .5); K.box('plain', 0, 0, 0, .5, .09, 3, { col: YE, b: .04 }); K.box('plain', 0, .045, 0, .3, .02, 3, { col: 0x1b1d20, b: 0 }); }
  for (const [x, z, w] of [[43, -8, 3], [57, 9, 3.4], [61, -4, 2.6]]) fl(K, x, z, w, w, D.stain, { a: x }); fan(lv, 58, 4.6, -19.7, 0, .7); fan(lv, 62, 4.6, 19.7, PI, .7);
  // 海報、賽程、受訪背板、吊掛螢幕
  const frame = (x, y, z, ry, w, h, uv, k = .8) => { K.at(x, y, z, ry); K.box('steel', 0, 0, .03, w + .12, h + .12, .06, { col: 0x7b8490 }); K.quad('artlit', 0, 0, .066, w, h, uv, { k }); };
  frame(36.3, 2.7, -7.5, H2, 1.5, 2.4, A.p7); frame(36.3, 2.7, -9.4, H2, 1.5, 2.4, A.pn); frame(36.3, 2.2, 12, H2, 1.5, 2, A.card); frame(49.7, 2.7, -8.6, -H2, 1.5, 2.4, A.pn); frame(65.7, 2.6, 17, -H2, 1.5, 2.4, A.p7); K.at(50.3, 2.2, 7.6, H2); K.box('coat', 0, 0, .04, 5.2, 3.2, .06, { col: DK }); both(s => K.quad('artlit', s * 1.3, 0, .075, 2.6, 2.6, A.spon, { k: .6 })); both(s => { K.at(50.7, 0, 7.6 + s * 2.9, 0); K.cyl('steel', 0, 1.2, 0, .02, 2.4, { seg: 6 }); for (let i = 0; i < 3; i++) K.bar('steel', [0, .5, 0], [cos(i * 2.1) * .3, .02, sin(i * 2.1) * .3], .025); K.box('coat', 0, 2.4, 0, .1, .4, .55, { col: DK }); K.box('neon', .06, 2.4, 0, .01, .34, .48, { col: 0xfff4e0, k: 1.8, b: 0 }); });
  for (const [x, z, a] of [[44.4, -5.6, 0], [58, 3.4, 0]]) { K.at(x, 4.4, z); K.box('coat', 0, 0, 0, 2.7, 1.5, .1, { col: DK }); both(s => K.cyl('steel', s * .9, 1.1, 0, .02, .8, { seg: 5 })); K.quad('artlit', 0, 0, .056, 2.56, 1.36, A.vs, { k: .9 }); K.quad('artlit', 0, 0, -.056, 2.56, 1.36, A.live, { ry: PI, k: .9 }); }
  return lamps;
}

/** 後台的布置：黑幕、重生準備室、飲料機旁、天花板走線、箱上的器材 */
function backstage2(K, lv) {
  // 舞台口兩側的黑幕，後台與光鮮的舞台只隔一層布
  both(s => { drape(K, 36.52, 2.35, s * 4.9, H2, 3.2, 4.6, 0x1c1722); drape(K, 36.62, 2.35, s * 3.5, H2, .8, 4.6, 0x7a1846); });
  // 重生準備室：地面綠區、滑軌布簾、牆上標示與手術燈
  K.at(55.2, .013, -17.2); K.box('epoxy', 0, 0, 0, 7.6, .02, 5, { col: 0x3f7a72, b: 0 }); both(s => { K.box('coat', 0, .008, s * 2.5, 7.6, .02, .09, { col: 0x9fffe8, b: 0 }); K.box('coat', s * 3.8, .008, 0, .09, .02, 5, { col: 0x9fffe8, b: 0 }); });
  K.at(49.75, 4.2, -13.5, -H2); K.box('coat', 0, 0, .04, 3.4, .9, .08, { col: DK }); K.quad('ctl', 0, 0, .085, 3.2, .8, CT.regen, { k: 1.1 }); K.zone(55); both(s => K.cyl('steel', 55.2 + s * 3.7, 3.05, -17.4, .022, 4.4, { axis: 'z', seg: 8, col: LT })); K.cyl('steel', 55.2, 3.05, -15.2, .022, 7.4, { axis: 'x', seg: 8, col: LT }); for (const x of [51.5, 58.9]) for (const z of [-19.4, -15.2]) K.cyl('steel', x, 4.5, z, .015, 2.9, { seg: 5, col: LT });
  drape(K, 51.5, 1.62, -18.6, H2, 1.8, 2.8, 0x5a9a94); drape(K, 58.9, 1.62, -18.3, H2, 2.4, 2.8, 0x5a9a94); drape(K, 58.1, 1.62, -15.2, 0, 1.5, 2.8, 0x5a9a94); for (const x of [54.3, 56.1]) drape(K, x, 1.7, -19.1, H2, .8, 2.6, 0x5a9a94);
  for (const x of [53.4, 55.2, 57]) { K.at(x, 3.1, -18.2); K.cyl('steel', 0, 1.2, 0, .03, 2.2, { seg: 8, col: LT }); K.bar('steel', [0, .3, 0], [.3, .08, .1], .035, { col: LT }); K.cyl('paint', .3, 0, .1, .3, .1, { rt: .2, seg: 22, col: 0xc8d2d6 }); for (let i = 0; i < 6; i++) K.cyl('neon', .3 + cos(i * 1.047) * .17, -.055, .1 + sin(i * 1.047) * .17, .055, .012, { seg: 10, col: 0xe0fff6, k: 1.9 }); K.at(x, 1.55, -19.7); K.box('paint', 0, 0, .04, 1.2, .3, .08, { col: 0xa8b6ba }); for (let i = 0; i < 4; i++) K.cyl('steel', -.42 + i * .16, 0, .1, .03, .04, { axis: 'z', seg: 10, col: [0x2fae6a, 0xe8e8e8, 0x3a8ae0, 0xd0342c][i] }); K.box('neon', .4, .05, .085, .2, .06, .01, { col: 0x40ffb0, k: 1.5, b: 0 }); }
  // 牆面：滅火器、門框護角、公告、時鐘、選手動線
  K.at(65.72, 2.0, 2.22, -H2); K.quad('ctl', 0, .30, .03, 1.7, .425, CT.sleep, { k: .8 }); K.at(50.28, 3.7, -5.4, H2); K.quad('ctl', 0, 0, .03, 2.8, .7, CT.sleep, { k: .8 }); K.at(50.3, 2.2, -7.6, H2); K.box('wood', 0, 0, .03, 2.4, 1.4, .05, { col: 0x9a7048 }); K.box('steel', 0, 0, .025, 2.5, 1.5, .04, { col: LT }); const R = rng(77); for (let i = 0; i < 14; i++) { const x = (R() - .5) * 2, y = (R() - .5) * 1.05; if (i % 4 === 0) K.quad('artlit', x, y, .062, .26, .4, [A.p7, A.pn, A.card][i / 4 % 3 | 0], { k: .7, rz: (R() - .5) * .2 }); else K.box('plain', x, y, .06, .18 + R() * .1, .24, .004, { col: [0xe8e4d8, 0xf0d070, 0xa8d8e8, 0xf0a8c0][i % 4], b: 0, rz: (R() - .5) * .2 }); }
  for (const [x, z, g] of [[50, -16, 1], [50, -11, 1], [50, -2, 1], [50, 3, 1], [50, 12, 1], [50, 17, 1]]) { K.at(x, 0, z); both(s => { K.box('plain', s * .27, .75, 0, .02, 1.5, .24, { col: YE, b: 0 }); for (let i = 0; i < 5; i++) K.box('plain', s * .282, .2 + i * .3, 0, .004, .12, .24, { col: 0x15171b, b: 0, rx: .5 }); }); }
  // 天花板：灑水管、出風口、投影線束、走線架吊桿
  K.cast = false; K.zone(44); for (const z of [-15, 7.5, 16]) { K.cyl('steel', 51, 5.72, z, .04, 29, { axis: 'x', seg: 8, col: 0xb03028 }); for (let i = 0; i < 9; i++) { K.cyl('steel', 38 + i * 3.3, 5.62, z, .018, .16, { seg: 6, col: LT }); K.cyl('steel', 38 + i * 3.3, 5.53, z, .045, .012, { seg: 10, col: LT }); } } for (const [x, z] of [[38.6, 5], [44, -9.6], [53, 9], [62, -3], [57, 17]]) { K.at(x, 5.5, z); K.box('paint', 0, 0, 0, 1.1, .16, 1.1, { col: 0xb4bcc0, b: .03 }); for (let i = 0; i < 6; i++) K.box('plain', 0, -.085, -.4 + i * .16, .9, .02, .05, { col: 0x23282d, b: 0 }); } K.cast = true;
  // 航空箱上的器材：電腦燈、線捲、耳機、安全帽
  const head = (x, y, z, a) => { K.at(x, y, z, a); K.box('plain', 0, .09, 0, .42, .18, .34, { col: 0x15171b, b: .03 }); both(s => K.box('plain', s * .19, .36, 0, .06, .4, .14, { col: 0x1b1e24, b: .02 })); K.cyl('plain', 0, .46, .04, .15, .34, { axis: 'z', seg: 16, rt: .12, col: 0x15171b }); K.cyl('glass', 0, .46, .215, .125, .02, { axis: 'z', seg: 16, col: 0x4a6a8a }); K.box('neon', .1, .1, .172, .1, .04, .004, { col: CY, k: 1.4, b: 0 }); }, coil = (x, y, z, c, r = .24) => { K.at(x, y, z); for (let i = 0; i < 4; i++) K.ring('plain', (i % 2) * .02, .03 + i * .045, 0, r - (i % 2) * .02, .024, { col: c }); };
  head(45, 1.4, 8.8, .4); head(45, 1.4, 9.6, -.3); coil(44.9, 1.4, 10.6, DK); coil(45.1, 1.4, 11.3, 0x8a2a22); head(60, 1.5, 3.6, 1.2); head(60, 1.5, 4.5, 1.9); coil(60, 1.5, 5.6, 0xc98a1c); coil(54.3, 1.5, -6, DK); head(55.6, 1.5, -6, .2); coil(60.4, 1.5, -16, 0x2a4a6a); coil(47.6, .02, 4.9, DK, .3); coil(64.8, .02, -5.2, 0xc98a1c, .3);
  // 牆邊立放：燈架腳、舞台地板、捲起的背板
  K.at(65.5, 0, -2.5, -H2); for (let i = 0; i < 4; i++) K.box('wood', -.3 + i * .05, 1.2, .1 + i * .06, 1.2, 2.4, .04, { col: [0x2b2f38, 0x8a6448, 0x2b2f38, 0x59606c][i], rx: -.07 }); K.at(36.55, 0, 1.0 - 12.4); for (let i = 0; i < 5; i++) K.cyl('steel', (i % 2) * .1, 1.5, i * .13, .045, 3, { seg: 9, rz: .06, col: i % 2 ? 0x59606c : LT }); K.at(49.45, 0, -4.1); for (let i = 0; i < 4; i++) K.cyl('cloth', -(i % 2) * .16, 1.1, i * .2, .09, 2.2, { seg: 12, rz: -.04, col: [PK, 0x23202c, 0x3a6a8a, 0xc8ccd0][i], k: .7 });
}
/* ---------- 貨運碼頭 ---------- */
function dock(K, lv) {
  // 東側大門敞開，看得到城市夜景
  cityGate(lv, 111.58, 6.35, 0, 46, 11.5, -H2); K.at(111.72, 0, 0, -H2); both(s => { K.box('coat', s * 23.6, 6.4, .5, 1.3, 12.8, 1, { col: 0x3c464e, b: .04 }); for (let i = 0; i < 6; i++) K.quad('decal', s * 23.6, 1.2 + i * 2, 1.01, 1.2, .3, D.hazard); K.box('neon', s * 22.9, 6.2, .9, .06, 11.6, .06, { col: CY, k: 1.8, b: 0 }); K.box('coat', s * 25.8, 6.2, .3, 3, 11.8, .4, { col: 0x59646b }); for (let i = 0; i < 6; i++) K.box('coat', s * 25.8, 1.2 + i * 2, .52, 2.8, .12, .06, { col: 0x3c464e }); }); K.box('coat', 0, 12.7, .5, 49, 1.2, 1, { col: 0x3c464e, b: .04 }); haz(K, 0, 12.7, 1.01, 46, .5); K.box('neon', 0, 12.08, .9, 46, .06, .06, { col: CY, k: 1.8, b: 0 }); K.box('coat', 0, .06, .6, 46, .14, 1.1, { col: YE });
  for (const z of [-24.6, 24.6]) beacon(lv, 110.4, 12.2, z, 0xffa030);
  // 起降標線與跑道燈
  K.at(97, .014, 0); K.geo('coat', new THREE.RingGeometry(13.4, 13.75, 72).rotateX(-H2), 0, 0, 0, { col: YE }); K.geo('coat', new THREE.RingGeometry(14.2, 14.3, 72).rotateX(-H2), 0, 0, 0, { col: 0xe8edf0 }); both(s => { for (let i = 0; i < 9; i++) { K.at(79 + i * 4, 0, s * 8.6); K.cyl('steel', 0, .03, 0, .16, .06, { seg: 12, col: 0x59646b }); K.cyl('neon', 0, .065, 0, .1, .02, { seg: 10, col: i % 2 ? 0x7fd8ff : 0xffffff, k: 2 }); } });
  for (const z of [-13, 13]) afl(K, 85.6, z * 12 / 13, 3.2, 3.2, A.b7, { a: -H2 }); afl(K, 80.6, 0, 6, 1.5, A.moor, { a: -H2 }); for (const [x, z, w] of [[90, 11, 5], [78, -12, 4], [101, -12, 6], [73, 12, 3]]) fl(K, x, z, w, w * .8, D.stain, { a: z }); for (const [x, z, w] of [[106, 15, 4], [79, 14, 3]]) fl(K, x, z, w, w * .8, D.pud, { mat: 'puddle', a: x });
  // 天車
  K.cast = false; for (const x of [83.6, 85]) K.box('coat', 0, 0, 0, .01, .01, .01); K.zone(84); for (const x of [83.6, 85.2]) K.box('coat', x, 11.4, 0, .5, .9, 55, { col: YE, b: 0 }); both(s => K.box('coat', 89, 11, s * 27.2, 45, .5, .5, { col: 0x3c464e, b: 0 })); K.box('coat', 84.4, 10.9, 12, 2.4, .8, 1.6, { col: 0x343c43 }); both(p => both(q => K.bar('steel', [84.4 + p * .5, 10.5, 12 + q * .4], [84.4 + p * 2.7, 9.62, 12 + q * 1.1], .035))); K.cast = true; K.at(83.33, 11.4, -6, -H2); K.quad('artdecal', 0, 0, .02, 3, .75, A.cargo);
  // 牆面標示、門邊號誌、油桶與棧板
  K.at(80, 6.6, -27.7); K.quad('artdecal', 0, 0, .4, 8, 4, A.hawk, { k: .9 }); K.at(86, 6.6, 27.7, PI); K.quad('artdecal', 0, 0, .4, 8, 4, A.hawk, { k: .9 }); for (const z of [-10, 10.5]) { K.at(66.3, 5.3, z, H2); K.quad('artdecal', 0, 1.35, .4, 2.4, 1.2, A.h2); }
  for (const [x, z] of [[69, 24], [70, 25.2], [68.6, 25.6]]) { K.at(x, 0, z); K.cyl('coat', 0, .45, 0, .3, .9, { seg: 14, col: x === 69 ? 0x2f5a78 : 0x8a3a30 }); for (const y of [.3, .6]) K.ring('coat', 0, y, 0, .305, .018, { col: 0x59646b }); K.cyl('steel', .12, .91, 0, .04, .03, { seg: 8 }); }
  for (const [x, z] of [[108.4, 21], [108.4, -22]]) { K.at(x, 0, z, .1); for (let i = 0; i < 5; i++) K.box('wood', 0, .16, -.5 + i * .25, 1.2, .03, .18, { col: 0xb08a5c }); for (const q of [-.5, 0, .5]) K.box('wood', q, .07, 0, .1, .13, 1.1, { col: 0x8a6a44 }); }
  dock2(K, lv);
  mist(lv, 68, -26, 111, 26, .14, 0x9fb4d8, .06);
}
/** 碼頭的布置：管制室、維修走道、分區標線、管線、維修架、進出貨設備 */
function dock2(K, lv) {
  // 吊在天車下的貨櫃
  container(K, { x0: 81.4, x1: 87.4, z0: 10.75, z1: 13.25, y0: 7, y1: 9.6, m: 'corr', col: 0x2f6a58 }); K.at(84.4, 6.97, 12); both(s => K.box('neon', s * 2.8, 0, 0, .12, .05, 2.2, { col: 0xffa030, k: 1.8, b: 0 }));
  // 西牆上方的碼頭管制室：斜玻璃、裡面有人值班
  K.at(66.25, 0, .4, H2); const w = 11.5; K.box('coat', 0, 5.75, 1.15, w, .4, 2.3, { col: 0x3c464e }); K.box('rib', 0, 9.05, 1.15, w, .5, 2.3, { col: 0x56646e, b: 0 }); K.box('coat', 0, 9.36, 1.25, w + .4, .14, 2.7, { col: 0x343c44 }); K.box('plain', 0, 6.35, 2.2, w, .85, .12, { col: 0x59656e }); haz(K, 0, 5.75, 2.32, w, .3); both(s => { K.box('rib', s * w / 2, 7.4, 1.15, .1, 3, 2.3, { col: 0x56646e, b: 0 }); for (let i = 0; i < 2; i++) K.bar('coat', [s * (w / 2 - 1 - i * 3), 5.6, 2], [s * (w / 2 - 1 - i * 3), 3.9, .1], .16, { col: 0x3c464e }); });
  K.quad('artlit', 0, 7.75, 2.12, w - .2, 2.05, A.win, { k: .9 }); for (let i = 0; i <= 6; i++) K.box('coat', -w / 2 + i * w / 6, 7.75, 2.24, .12, 2.2, .14, { col: 0x23292f }); K.box('neon', 0, 8.86, 2.26, w - .4, .05, .04, { col: 0xffd9a0, k: 1.8, b: 0 }); K.quad('ctl', -3.6, 6.36, 2.268, 1.8, .7, CT.clock); K.quad('artdecal', 2.6, 6.36, 2.27, 2.8, .7, A.cargo); both(s => { K.cyl('coat', s * 5, 9.8, 1.9, .16, .4, { seg: 12, col: 0x343c44 }); K.cyl('neon', s * 5, 9.7, 2.12, .2, .06, { axis: 'z', seg: 14, col: 0xfff2dc, k: 2 }); });
  // 兩側高處的維修走道、立管與配線
  K.cast = false; both(s => { const z = s * 26.9; K.zone(90); K.box('plate', 89, 9.6, z, 44.6, .08, 1.3, { col: 0x8b959c, b: 0 }); K.box('coat', 89, 9.52, z - s * .64, 44.6, .22, .08, { col: YE, b: 0 }); for (const y of [10.05, 10.5]) K.cyl('steel', 89, y, z - s * .62, .022, 44.6, { axis: 'x', seg: 6, col: LT }); for (let i = 0; i <= 22; i++) K.cyl('steel', 66.9 + i * 2.01, 10.05, z - s * .62, .02, .92, { seg: 5, col: LT }); for (let i = 0; i < 8; i++) { K.bar('coat', [67.5 + i * 6.15, 9.5, z - s * .55], [67.5 + i * 6.15, 8.5, s * 27.6], .1, { col: 0x3c464e }); K.box('neon', 70 + i * 5.6, 9.5, z, 1.1, .03, .1, { col: 0xffe0b8, k: 1.5, b: 0 }); }
    for (const [y, r, c] of [[4.05, .13, 0x8a5a2a], [3.7, .08, 0x3a6a7a], [3.45, .06, 0x8b949a]]) { K.cyl('steel', 89, y, s * 27.42, r, 45, { axis: 'x', seg: 10, col: c }); for (let i = 0; i < 12; i++) K.cyl('steel', 68 + i * 4, y, s * 27.42, r + .03, .06, { axis: 'x', seg: 10, col: 0x59646b }); } }); K.cast = true;
  // 消防栓箱、充電樁、警示燈
  for (const [x, s] of [[77, -1], [89, 1], [102, -1]]) { K.at(x, 0, s * 27.62, s > 0 ? PI : 0); K.box('paint', 0, 1.25, .18, .9, 1.1, .3, { col: 0xb02820, b: .03 }); K.box('glass', 0, 1.35, .34, .6, .6, .02, { col: 0x3a2a2a }); K.ring('cloth', 0, 1.35, .33, .2, .05, { rx: 0, col: 0xd8d0c0 }); K.box('neon', 0, 1.95, .2, .3, .1, .16, { col: 0xff3a2a, k: 1.6, b: .02 }); }
  // 地面：車道、分區框、編號、導引箭頭、排水溝、胎痕
  K.at(89, .013, 0); both(s => { for (const z of [15.2, 24.6]) K.box('coat', 0, 0, s * z, 43, .012, .12, { col: 0xd8dde0, b: 0 }); for (let i = 0; i < 14; i++) K.box('coat', -20.5 + i * 3.1, 0, s * 13.9, 1.5, .012, .1, { col: YE, b: 0 }); }); for (const [x, z, a] of [[90, -14.6, 0], [100, -14.6, 0], [92, 14.6, PI], [102, 14.6, PI]]) fl(K, x, z, 2, 1, D.arrow, { a, col: 0xe8edf0 });
  for (const [x, z, W, d] of [[72, -20, 7, 3.6], [92, -21, 7, 3.6], [100, 25.6, 13, 3], [84, 18, 7, 3.6]]) { K.at(x, .014, z); both(s => { K.box('coat', 0, 0, s * d / 2, W, .012, .14, { col: YE, b: 0 }); K.box('coat', s * W / 2, 0, 0, .14, .012, d, { col: YE, b: 0 }); }); } fl(K, 100, 23.4, 7, 1.75, CT.bay, { mat: 'ctldecal', a: PI }); fl(K, 70.6, -11.7, 3.2, .8, CT.bay, { mat: 'ctldecal', a: -H2 }); fl(K, 70.6, 11.8, 3.2, .8, CT.bay, { mat: 'ctldecal', a: -H2 }); for (const z of [-9.9, 9.9]) { K.at(89, .012, z); K.box('steel', 0, 0, 0, 42, .02, .5, { col: 0x59646b, b: 0 }); for (let i = 0; i < 84; i++) K.box('plain', -20.8 + i * .5, .008, 0, .16, .012, .4, { col: 0x07080a, b: 0 }); }
  for (const z of [-17.6, -16, 16.4]) { K.zone(80); K.tube('plain', [[69, .012, z], [80, .012, z + .5], [92, .012, z - .4], [107, .012, z + .2]], .012, { col: 0x23262a }); }
  // 連到飛船的燃料管、岸電與接頭
  for (const [c, r, p] of [[0x1b1d20, .09, [[98.6, .5, -11.6], [97.2, .09, -10.4], [95.4, .09, -8.6], [95.2, 1.1, -3.6], [95.4, 2.3, -2.3]]], [0xc98a1c, .06, [[98.6, .5, -12.2], [96, .06, -11.4], [92, .06, -8.4], [91.4, 1.2, -3.6], [91.6, 2.2, -2.3]]], [0x2f5a78, .05, [[79, .06, -6], [82, .05, -7.6], [87, .05, -6.4], [89.2, 1.4, -3.2], [89.4, 2.4, -2.3]]]]) { K.zone(95); K.tube('plain', p, r, { col: c, n: K.hi ? 34 : 14 }); const e = p[4]; K.at(e[0], e[1], e[2]); K.cyl('steel', 0, 0, 0, r * 1.7, .16, { axis: 'z', seg: 12, col: 0xd4dade }); }
  // 飛船旁的維修平台梯（貼著機翼下緣，不擋路）
  sparks(lv, [[89.8, 2.6, 5.2], [103.2, 2.6, -5.2]]); beacon(lv, 67.2, 5.3, -10, 0xffa030); beacon(lv, 67.2, 5.3, 10.5, 0xffa030);
}
export function dressArena(K, lv) {
  tunnel(K, lv); stands(K, lv); ends(K, lv); rig(K, lv); field(K, lv); const c = backstage(K, lv); dock(K, lv); if (!lv.mobile) { for (let i = 0; i < 6; i++) for (const z of [-19, -7, 7, 19]) c.push([71 + i * 7.4, 12, z, 3.6, 11, 0xffe0b8, .035]); cones(lv, c); } dust(lv, 0xe8d8ff, .16);
}
export const ARENA_AIR = [{ to: -36, hemi: [0xb8a8e8, 0x2c2438, 1.15], sun: .5, fog: 0x140f20, dens: .012, env: .7 }, { to: 36, hemi: [0xb4a4e0, 0x3a2440, 1.2], sun: 1.25, fog: 0x1c1230, dens: .0075, env: .85 }, { to: 66, hemi: [0xccd4dc, 0x40444c, 1.1], sun: .9, fog: 0x1c1d20, dens: .009, env: .8 }, { to: 999, hemi: [0xb4c0dc, 0x4a3c34, 1.35], sun: 1, fog: 0x1c1a28, dens: .008, env: .9 }];
