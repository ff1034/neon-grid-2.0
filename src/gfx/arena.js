// 第 3 章「冠軍之夜」的場景：選手通道、競技場、後台、貨運碼頭。碰撞仍以關卡方塊為準，這裡只加外觀
import * as THREE from 'three';
import { DECAL as D } from './kit.js';
import { both, rng, haz, truss, fl } from './grid.js';
import { cones, dust, mist, fan, beacon } from './scenic.js';
import { ART as A, screen, ribbon, ledFloor, movers, crowd, flashes, confetti, cityGate } from './arenafx.js';
const { PI, abs, floor, max, min, round, sin, cos } = Math, H2 = PI / 2, YE = 0xc9981c, DK = 0x14171d, LT = 0x9aa3ab, PK = 0xff4fa8, CY = 0x3ad0ff, PU = 0xb06bff;
const ROOMS = [['a', -60, -5, -36, 5, 5], ['b', -36, -30, 36, 30, 20], ['c', 36, -20, 66, 20, 6], ['d', 66, -28, 112, 28, 14]], roomAt = (x, z) => ROOMS.find(r => x > r[1] && x < r[3] && z > r[2] && z < r[4]);
const afl = (K, x, z, w, d, uv, o = {}) => fl(K, x, z, w, d, uv, { ...o, mat: 'artdecal' });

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
      if (low) for (let i = 0; i < L / 4; i++) { const x = (R() - .5) * (L - 1.6), q = R(); if (q < .3) { K.box('coat', x, 1.75, .1, .5, .7, .16, { col: 0x8f969c }); K.quad('decal', x, 1.75, .185, .44, .3, D.gauge); K.cyl('steel', x, (2.1 + top) / 2, .07, .025, top - 2.1, { seg: 6 }); } else if (q < .55) { K.box('coat', x, 1.5, .1, .3, .62, .16, { col: 0xb03028, b: .03 }); } else K.quad('decal', x, 2.9, .034, 1.1, 2.6, R() < .5 ? D.leak : D.streak); }
    }
    if (k === 'd') { if (b.x0 > 111) return;
      K.box('concrete', 0, min(1.5, top) / 2, .04, L, min(1.5, top), .08, { col: 0xb8b8b4, b: 0 }); if (low) haz(K, 0, 1.62, .06, L, .24); if (top > 2) K.box('rib', 0, (1.8 + top) / 2, .03, L, top - 1.8, .06, { col: 0x56646e, b: 0 }); if (L < 3) return; const n = max(1, round(L / 6)); for (let i = 0; i <= n; i++) { const x = -L / 2 + .35 + (L - .7) * i / n; both(q => K.box('coat', x + q * .22, top / 2, .22, .05, top, .44, { col: 0x3c464e, b: 0 })); K.box('coat', x, top / 2, .22, .44, top, .05, { col: 0x303940, b: 0 }); K.quad('decal', x, 1.1, .45, .5, 1.9, D.leak); }
      for (const [y, h] of [[4.6, .22], [8.6, .22], [top - .3, .5]]) K.box('coat', 0, y, .2, L, h, .3, { col: 0x3c464e, b: 0 }); if (H > 6) for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n, q = R(); if (q < .4) { K.box('coat', x, 6.6, .1, 3, 2, .12, { col: 0x465058 }); K.quad('decal', x, 6.6, .165, 2.8, 1.86, D.louver); } else if (q < .75) { K.box('coat', x, 2.6, .16, 1.7, 1.5, .22, { col: 0x59646b }); both(m => K.quad('decal', x + m * .41, 2.6, .273, .78, 1.4, D['swg' + (m > 0 ? 1 : 0)])); for (const p of [-.5, 0, .5]) K.cyl('steel', x + p, 3.95, .12, .05, 1.3, { seg: 7 }); } }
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
  // 毛巾、水瓶、護具
  K.at(-50, .53, 3.8); K.box('cloth', -1.6, .05, 0, .5, .08, .4, { col: 0xe8eef2 }); K.box('cloth', -1.35, .1, .05, .42, .05, .36, { col: PK, k: .8 }); for (let i = 0; i < 4; i++) { K.cyl('glass', .4 + i * .16, .13, -.1 + (i % 2) * .12, .035, .22, { seg: 8, col: 0x9fd8ff }); K.cyl('plain', .4 + i * .16, .255, -.1 + (i % 2) * .12, .02, .04, { seg: 8, col: 0xf0f4f8 }); } K.ball('paint', 1.7, .13, 0, .15, { seg: 12, col: 0x2b3340 }); K.box('neon', 1.7, .14, -.145, .18, .03, .02, { col: CY, k: 1.8, b: 0 });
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
  // 導播牆：八格監看畫面
  K.at(43, 3, 19.7, PI); K.box('coat', 0, 0, .1, 6.6, 2.5, .2, { col: DK, b: .03 }); for (let i = 0; i < 8; i++) { const x = -2.4 + (i % 4) * 1.6, y = .56 - (i >> 2) * 1.12; K.box('plain', x, y, .2, 1.54, 1.06, .06, { col: 0x07080a }); K.quad('artlit', x, y, .235, 1.44, .96, A['c' + [0, 1, 2, 3, 3, 0, 1, 2][i]], { k: 1 }); } K.quad('artlit', 0, 1.62, .1, 1.2, .6, A.air, { k: 1.2 });
  // 化妝鏡：一圈燈泡
  for (const z of [6.2, 9.2]) { K.at(49.72, 1.75, z, -H2); K.box('coat', 0, 0, .04, 2.2, 1.5, .08, { col: 0x3a3032 }); K.box('glass', 0, 0, .09, 1.7, 1.1, .02, { col: 0x9fb0b8, b: 0 }); for (let i = 0; i < 7; i++) both(s => K.ball('neon', -.9 + i * .3, s * .65, .12, .05, { seg: 8, col: 0xffe0b0, k: 1.8 })); both(s => { for (const y of [-.3, 0, .3]) K.ball('neon', s * .98, y, .12, .05, { seg: 8, col: 0xffe0b0, k: 1.8 }); }); K.box('wood', 0, -.9, .16, 2.3, .06, .3, { col: 0xb08a68 }); for (let i = 0; i < 5; i++) K.cyl('paint', -.7 + i * .3, -.8, .16, .035, .12 + (i % 2) * .06, { seg: 8, col: [PK, 0xf0e8e0, CY, 0x2b2f3b, YE][i] }); }
  // 標示、膠帶、走線
  K.at(36.3, 4.55, 12, H2); K.quad('artdecal', 0, -.8, .04, 4, 1, A.back); K.at(49.72, 3.6, -5, -H2); K.quad('artdecal', 0, 0, .04, 3.8, .95, A.quiet); K.at(65.72, 3.4, 0, -H2); K.quad('artdecal', 0, 0, .04, 5.4, 1.35, A.cargo); K.at(65.72, 2.3, 0, -H2); K.quad('decal', 0, 0, .04, 2.6, 1.3, D.arrow, { col: 0xffd27a });
  for (const [x, z] of [[42, 3], [45.5, -6], [54, 7], [58, -8.5], [61, 10]]) afl(K, x, z, .6, .6, A.tape); both(s => { K.at(51, .014, s * 1.55 + .5); K.box('neon', 0, 0, 0, 29, .012, .07, { col: 0xc8a030, k: .5, b: 0 }); }); fl(K, 55, .5, 2, 1, D.arrow, { col: 0xffe08a }); fl(K, 41, .5, 2, 1, D.arrow, { col: 0xffe08a });
  for (const [a, b, c] of [[[43, .03, 17.6], [40, .03, 8], [37.2, .03, -4]], [[44, .03, 17.6], [47, .03, 14], [49.4, .03, 14.4]], [[51, .03, 14.4], [56, .03, 9.4], [64, .03, 8]], [[43, .03, -18], [46.6, .03, -12], [49.4, .03, -13.4]]]) { K.zone(a[0]); K.tube('plain', [a, b, c], .035, { col: DK }); K.tube('plain', [a, b, c].map(([x, y, z]) => [x + .12, y, z + .1]), .025, { col: 0x7a2e2a }); }
  for (const x of [39.2, 53]) { K.at(x, .05, .5); K.box('plain', 0, 0, 0, .5, .09, 3, { col: YE, b: .04 }); K.box('plain', 0, .045, 0, .3, .02, 3, { col: 0x1b1d20, b: 0 }); }
  for (const [x, z, w] of [[43, -8, 3], [57, 9, 3.4], [61, -4, 2.6]]) fl(K, x, z, w, w, D.stain, { a: x }); fan(lv, 58, 4.6, -19.7, 0, .7); fan(lv, 62, 4.6, 19.7, PI, .7);
  // 海報、賽程、受訪背板、吊掛螢幕
  const frame = (x, y, z, ry, w, h, uv, k = .8) => { K.at(x, y, z, ry); K.box('steel', 0, 0, .03, w + .12, h + .12, .06, { col: 0x7b8490 }); K.quad('artlit', 0, 0, .066, w, h, uv, { k }); };
  frame(36.3, 2.7, -7, H2, 1.5, 2.4, A.p7); frame(36.3, 2.7, -9.2, H2, 1.5, 2.4, A.pn); frame(36.3, 2.7, 6.4, H2, 1.5, 2, A.card); frame(49.7, 2.7, -8.6, -H2, 1.5, 2.4, A.pn); frame(65.7, 2.6, 17, -H2, 1.5, 2.4, A.p7); K.at(50.3, 2.2, 7.6, H2); K.box('coat', 0, 0, .04, 5.2, 3.2, .06, { col: DK }); both(s => K.quad('artlit', s * 1.3, 0, .075, 2.6, 2.6, A.spon, { k: .6 })); both(s => { K.at(50.7, 0, 7.6 + s * 2.9, 0); K.cyl('steel', 0, 1.2, 0, .02, 2.4, { seg: 6 }); for (let i = 0; i < 3; i++) K.bar('steel', [0, .5, 0], [cos(i * 2.1) * .3, .02, sin(i * 2.1) * .3], .025); K.box('coat', 0, 2.4, 0, .1, .4, .55, { col: DK }); K.box('neon', .06, 2.4, 0, .01, .34, .48, { col: 0xfff4e0, k: 1.8, b: 0 }); });
  for (const [x, z, a] of [[44.4, -5.6, 0], [58, 3.4, 0]]) { K.at(x, 4.4, z); K.box('coat', 0, 0, 0, 2.7, 1.5, .1, { col: DK }); both(s => K.cyl('steel', s * .9, 1.1, 0, .02, .8, { seg: 5 })); K.quad('artlit', 0, 0, .056, 2.56, 1.36, A.vs, { k: .9 }); K.quad('artlit', 0, 0, -.056, 2.56, 1.36, A.live, { ry: PI, k: .9 }); }
  return lamps;
}

/* ---------- 貨運碼頭 ---------- */
function dock(K, lv) {
  // 東側大門敞開，看得到城市夜景
  cityGate(lv, 111.58, 6.35, 0, 46, 11.5, -H2); K.at(111.72, 0, 0, -H2); both(s => { K.box('coat', s * 23.6, 6.4, .5, 1.3, 12.8, 1, { col: 0x3c464e, b: .04 }); for (let i = 0; i < 6; i++) K.quad('decal', s * 23.6, 1.2 + i * 2, 1.01, 1.2, .3, D.hazard); K.box('neon', s * 22.9, 6.2, .9, .06, 11.6, .06, { col: CY, k: 1.8, b: 0 }); K.box('coat', s * 25.8, 6.2, .3, 3, 11.8, .4, { col: 0x59646b }); for (let i = 0; i < 6; i++) K.box('coat', s * 25.8, 1.2 + i * 2, .52, 2.8, .12, .06, { col: 0x3c464e }); }); K.box('coat', 0, 12.7, .5, 49, 1.2, 1, { col: 0x3c464e, b: .04 }); haz(K, 0, 12.7, 1.01, 46, .5); K.box('neon', 0, 12.08, .9, 46, .06, .06, { col: CY, k: 1.8, b: 0 }); K.box('coat', 0, .06, .6, 46, .14, 1.1, { col: YE });
  for (const z of [-24.6, 24.6]) beacon(lv, 110.4, 12.2, z, 0xffa030);
  // 起降標線與跑道燈
  K.at(97, .014, 0); K.geo('coat', new THREE.RingGeometry(13.4, 13.75, 72).rotateX(-H2), 0, 0, 0, { col: YE }); K.geo('coat', new THREE.RingGeometry(14.2, 14.3, 72).rotateX(-H2), 0, 0, 0, { col: 0xe8edf0 }); both(s => { for (let i = 0; i < 9; i++) { K.at(79 + i * 4, 0, s * 8.6); K.cyl('steel', 0, .03, 0, .16, .06, { seg: 12, col: 0x59646b }); K.cyl('neon', 0, .065, 0, .1, .02, { seg: 10, col: i % 2 ? 0x7fd8ff : 0xffffff, k: 2 }); } });
  for (const z of [-13, 13]) afl(K, 86, z, 4, 4, A.b7, { a: -H2 }); afl(K, 80.6, 0, 6, 1.5, A.moor, { a: -H2 }); for (const [x, z, w] of [[90, 11, 5], [78, -12, 4], [101, -12, 6], [73, 12, 3]]) fl(K, x, z, w, w * .8, D.stain, { a: z }); for (const [x, z, w] of [[106, 15, 4], [79, 14, 3]]) fl(K, x, z, w, w * .8, D.pud, { mat: 'puddle', a: x });
  // 天車
  K.cast = false; for (const x of [83.6, 85]) K.box('coat', 0, 0, 0, .01, .01, .01); K.zone(84); for (const x of [83.6, 85.2]) K.box('coat', x, 11.4, 0, .5, .9, 55, { col: YE, b: 0 }); both(s => K.box('coat', 89, 11, s * 27.2, 45, .5, .5, { col: 0x3c464e, b: 0 })); K.box('coat', 84.4, 10.9, 12, 2.4, .8, 1.6, { col: 0x343c43 }); K.cyl('steel', 84.4, 8.7, 12, .025, 3.6, { seg: 5 }); K.box('coat', 84.4, 6.8, 12, .4, .5, .3, { col: YE }); K.ring('steel', 84.4, 6.4, 12, .16, .035, { rx: 0 }); K.cast = true; K.at(83.33, 11.4, -6, -H2); K.quad('artdecal', 0, 0, .02, 3, .75, A.cargo);
  // 牆面標示、門邊號誌、油桶與棧板
  K.at(80, 6.6, -27.7); K.quad('artdecal', 0, 0, .4, 8, 4, A.hawk, { k: .9 }); K.at(98, 6.6, 27.7, PI); K.quad('artdecal', 0, 0, .4, 8, 4, A.hawk, { k: .9 }); K.at(66.3, 5.3, -10, H2); K.quad('artdecal', 0, .5, .4, 2.4, 1.2, A.h2);
  for (const [x, z] of [[69, 24], [70, 25.2], [68.6, 25.6]]) { K.at(x, 0, z); K.cyl('coat', 0, .45, 0, .3, .9, { seg: 14, col: x === 69 ? 0x2f5a78 : 0x8a3a30 }); for (const y of [.3, .6]) K.ring('coat', 0, y, 0, .305, .018, { col: 0x59646b }); K.cyl('steel', .12, .91, 0, .04, .03, { seg: 8 }); }
  for (const [x, z] of [[108.4, 21], [108.4, -22]]) { K.at(x, 0, z, .1); for (let i = 0; i < 5; i++) K.box('wood', 0, .16, -.5 + i * .25, 1.2, .03, .18, { col: 0xb08a5c }); for (const q of [-.5, 0, .5]) K.box('wood', q, .07, 0, .1, .13, 1.1, { col: 0x8a6a44 }); }
  mist(lv, 68, -26, 111, 26, .14, 0x9fb4d8, .06);
}
export function dressArena(K, lv) {
  tunnel(K, lv); stands(K, lv); ends(K, lv); rig(K, lv); field(K, lv); const c = backstage(K, lv); dock(K, lv); if (!lv.mobile) { for (let i = 0; i < 6; i++) for (const z of [-19, -7, 7, 19]) c.push([71 + i * 7.4, 12, z, 3.6, 11, 0xffe0b8, .035]); cones(lv, c); } dust(lv, 0xe8d8ff, .16);
}
export const ARENA_AIR = [{ to: -36, hemi: [0xb8a8e8, 0x2c2438, 1.15], sun: .5, fog: 0x140f20, dens: .012, env: .7 }, { to: 36, hemi: [0xb4a4e0, 0x3a2440, 1.2], sun: 1.25, fog: 0x1c1230, dens: .0075, env: .85 }, { to: 66, hemi: [0xccd4dc, 0x40444c, 1.1], sun: .9, fog: 0x1c1d20, dens: .009, env: .8 }, { to: 999, hemi: [0xb4c0dc, 0x4a3c34, 1.35], sun: 1, fog: 0x1c1a28, dens: .008, env: .9 }];
