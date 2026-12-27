// 第 5 章「熔岩之上」的建築：岩洞、熔岩裡的柱墩、屋架、橋、招牌牆、天車、吊掛線、高爐出渣口、升降梯井
import * as THREE from 'three';
import { DECAL as D } from './kit.js';
import { radial } from './textures.js';
import { truss, haz } from './grid.js';
import { cones, dust, beacon, fan, sparks } from './scenic.js';
import { MK, sub, sub1, river, cavern, cinders, shine, spill, arms, flock, ISLES } from './magmafx.js';
import { addPart, KINDS } from './bodyparts.js';
import { magmaDetail } from './magmadetail.js';
const { PI, abs, floor, max, min, round, sin, cos, hypot } = Math, H2 = PI / 2, LV = -4.2, YE = 0xd0951c, DK = 0x22262b, GR = 0x59636c, LT = 0x9aa3ab, ST = 0x4c545c, RU = 0x5a6872, OR = 0xff8a3a, WA = 0xffd0a0;
const both = f => { for (const s of [1, -1]) f(s); }, ry = s => s > 0 ? 0 : PI, mid = b => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.z1 - b.z0], rng = s => { s = (abs(s * 7919 | 0) + 13) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const ROOF = 17, BAY = [...Array(17)].map((_, i) => -75.4 + i * 11.8), COL = 24.6;

export const MAGMA_LOOK = { closed: true, fog: 0x21140f, dens: .0098, sky: [0x0c0403, 0x24100a, 0x4a1a0a], cloud: [0x5a2010, .5], hemi: [0xe8dcd8, 0xb8704c, 1.3], sun: [0xffdcb8, 1.5], sunDir: [12, 50, -9], exposure: 1.12 };
export const MAGMA_AIR = [
  { to: -50, hemi: [0xe6dcd8, 0xb8704c, 1.25], sun: 1.3, fog: 0x21140f, dens: .0095, env: .85 },
  { to: -22, hemi: [0xeed0bc, 0xd8662c, 1.3], sun: 1.1, fog: 0x26130c, dens: .0090, env: .8 },
  { to: 24, hemi: [0xdce4ea, 0x9a7664, 1.3], sun: 1.5, fog: 0x1d1613, dens: .0084, env: .95 },
  { to: 67, hemi: [0xe8d4c8, 0xc4683a, 1.25], sun: 1.2, fog: 0x24150e, dens: .0088, env: .85 },
  { to: 999, hemi: [0xdce8f0, 0x8a8280, 1.25], sun: 1.4, fog: 0x1a1919, dens: .0076, env: .95 }];

/* ---------- 屋頂 ---------- */
/** 屋頂：桁架、檁條、風管、電纜橋架。每一根都接到兩側立在熔岩裡的大柱 */
export function magmaCeil(K, b, lv) {
  K.cast = false; const y = ROOF; for (const x of BAY) { K.at(x, 0, 0); truss(K, [0, y - .15, -COL], [0, y - .15, COL], 2.1, ST, .24); both(s => { K.bar('coat', [0, y - 5.2, s * COL], [0, y - 2.3, s * (COL - 3.6)], .22, { col: ST }); }); }
  for (const z of [-19.5, -13, -6.5, 0, 6.5, 13, 19.5]) { K.zone(20); for (let i = 0; i < 16; i++) { K.zone((BAY[i] + BAY[i + 1]) / 2); K.bar('coat', [BAY[i], y - .22, z], [BAY[i + 1], y - .22, z], .2, { h: .3, col: 0x444a50 }); if (i % 3 === 0) { K.bar('coat', [BAY[i], y - .3, z], [BAY[i + 1], y - .3, z > 0 ? z - 6.5 : z + 6.5], .09, { col: 0x444a50 }); } } }
  // 兩條大風管，每跨都有吊環；向下的出風口
  for (const z of [-9.6, 9.6]) for (let i = 0; i < 16; i++) { const x = (BAY[i] + BAY[i + 1]) / 2; K.at(x, 13.7, z); K.cyl('steel', 0, 0, 0, .58, 11.8, { axis: 'x', seg: 20, col: 0x8b857e }); for (const q of [-5.8, -1.9, 1.9]) K.ring('steel', q, 0, 0, .6, .035, { rx: 0, ry: H2, col: 0x6a6460 }); both(s => K.bar('steel', [-5.9, 0, s * .6], [-5.9, 1.2, s * .6], .04, { col: DK })); if (i % 2) { K.cyl('steel', 0, -.85, 0, .3, .7, { rt: .26, seg: 16, col: 0x7a746e }); K.cyl('steel', 0, -1.3, 0, .5, .24, { rt: .3, seg: 16, col: 0x7a746e }); K.box('neon', .59, .1, 0, .02, .02, .02, { col: 0xff5030 }); } }
  for (const [z, q] of [[-3.6, 0], [16.4, 1]]) for (let i = 0; i < 16; i++) { K.at((BAY[i] + BAY[i + 1]) / 2, 14.2, z); both(s => K.box('steel', 0, 0, s * .32, 11.8, .1, .03, { col: LT, b: 0 })); for (let j = 0; j < 9; j++) K.box('steel', -5.6 + j * 1.4, -.04, 0, .06, .02, .62, { col: LT, b: 0 }); for (let j = 0; j < 4; j++) K.cyl('plain', 0, .03, -.22 + j * .15, .045, 11.8, { axis: 'x', seg: 6, col: [0x1a1d20, 0x9a4a22, 0x1a1d20, 0x2f5a78][(j + q) % 4] }); both(s => K.bar('steel', [-5.9, 0, s * .32], [-5.9, .9, s * .32], .03, { col: DK })); }
  for (const z of [-15.6, 4.4]) for (let i = 0; i < 16; i++) { K.at((BAY[i] + BAY[i + 1]) / 2, 14.55, z); K.cyl('paint', 0, 0, 0, .09, 11.8, { axis: 'x', seg: 10, col: 0xa8321e }); for (let j = 0; j < 3; j++) { K.cyl('paint', -4 + j * 4, -.22, 0, .03, .4, { seg: 6, col: 0xa8321e }); K.cyl('steel', -4 + j * 4, -.44, 0, .08, .04, { seg: 10, col: 0xc8a870 }); } }
  K.cast = true;
}
/** 吊燈：由桁架垂下的鋼索吊著，燈罩下才有光錐 */
function lamps(K, lv) {
  const L = lv.level.lights.filter(l => l[1] > 6), C = []; K.cast = false; for (const [x, y, z, c] of L) { K.at(x, y, z); K.cyl('steel', 0, (15 - y) / 2 + .5, 0, .025, 14.2 - y, { seg: 5, col: DK }); K.cyl('coat', 0, .46, 0, .16, .34, { rt: .1, seg: 12, col: DK }); K.cyl('steel', 0, .16, 0, .62, .34, { rt: .2, seg: 24, open: true, col: 0x6a7076 }); K.cyl('neon', 0, .02, 0, .5, .05, { seg: 24, col: c, k: 2.6 }); K.ring('steel', 0, 0, 0, .62, .03, { col: LT }); for (let i = 0; i < 4; i++) K.box('steel', cos(i * H2) * .3, -.02, sin(i * H2) * .3, i % 2 ? .02 : .6, .02, i % 2 ? .6 : .02, { col: DK, b: 0 }); C.push([x, y - .05, z, y * .46, y * .92, c, .055]); } K.cast = true; cones(lv, C);
}

/* ---------- 撐在熔岩裡的東西 ---------- */
/** 橋墩：耐火混凝土、隔熱鋼環、冷卻水管，熔岩線的地方燒紅 */
function pier(K, x, z, r, top, rough) {
  const H = top - LV + 1.6, sg = K.hi ? 22 : 12; K.at(x, LV, z); K.cyl('concrete', 0, H / 2 - 1.6, 0, r, H, { seg: sg, col: 0x9a8478 }); K.cyl('concrete', 0, .1, 0, r * 1.45, .9, { rt: r * 1.2, seg: sg, col: 0x3a2a24 }); K.cyl('neon', 0, .06, 0, r * 1.5, .14, { rt: r * 1.46, seg: sg, col: 0xff5a14, k: 1.7 }); const h = top - LV; for (const q of h > 2.4 ? [.34, .6] : [.55]) { K.cyl('coat', 0, h * q, 0, r * 1.09, .34, { seg: sg, col: 0x5a4e48 }); K.ring('steel', 0, h * q + .24, 0, r * 1.12, .05, { col: 0x7a8890 }); K.ring('steel', 0, h * q - .24, 0, r * 1.12, .05, { col: 0x7a8890 }); } K.cyl('coat', 0, h - .16, 0, r * 1.3, .32, { rt: r * 1.55, seg: sg, col: ST });
}
/** 大柱：格構鋼柱，底下是熔岩裡的墩 */
function column(K, x, s, i) {
  const z = s * COL; pier(K, x, z, 1.15, -.9); K.at(x, 0, z, s > 0 ? PI : 0); const top = ROOF - .1, h = top + .9; K.box('coat', 0, -.8, 0, 1.7, .2, 1.7, { col: ST }); both(p => both(q => K.box('coat', p * .46, top - h / 2, q * .46, .2, h, .2, { col: RU, b: .02 }))); for (let j = 0, y = -.6; y < top - 1.2; j++, y += 1.25) { const f = j % 2 ? 1 : -1; both(q => { K.bar('coat', [-.46 * f, y, q * .46], [.46 * f, y + 1.25, q * .46], .09, { col: ST }); K.bar('coat', [q * .46, y, -.46 * f], [q * .46, y + 1.25, .46 * f], .09, { col: ST }); }); if (j % 4 === 3) K.box('coat', 0, y, 0, 1.12, .12, 1.12, { col: ST, b: 0 }); }
  K.box('coat', 0, 2.4, .58, 1.12, 1.9, .06, { col: YE, k: .85 }); haz(K, 0, 1.55, .615, 1.1, .2); K.quad('decal', 0, 2.75, .616, .5, .68, D['n' + (i % 10)], { col: 0x1a1712 }); K.box('coat', 0, 11.7, .8, 1.3, .5, 1.1, { col: ST }); K.box('coat', 0, 5.9, .56, .3, 3.4, .12, { col: DK, b: .02 }); K.box('neon', 0, 5.9, .63, .07, 3.1, .03, { col: 0x4ad8ff, k: 1.7, b: 0 }); if (K.hi) { K.tube('plain', [[.66, -.6, .3], [.7, 4, .3], [.66, 9, .3], [.7, 14.4, .3]], .05, { col: 0x8a3a22 }); K.cyl('steel', -.66, 6.8, .3, .07, 15, { seg: 8, col: 0x7a8890 }); }
}
/** 平台底下：主樑、小樑、橋墩、側邊護板與警示線 */
function under(K, lv, b) {
  const [x, z, w, d] = mid(b), y = b.y0, thin = min(w, d) < 7; K.zone(x); K.cast = false; const seg = max(1, round(w / 14));
  for (let i = 0; i < seg; i++) { const cx = b.x0 + (i + .5) * w / seg, l = w / seg; K.at(cx, y, z); both(s => { K.box('coat', 0, .6, s * (d / 2 + .03), l - .02, 1.16, .08, { col: 0x6a5c54, b: .02 }); haz(K, 0, 1.0, s * (d / 2 + .076), l, .26, { ry: ry(s) }); K.box('steel', 0, .3, s * (d / 2 + .12), l, .1, .1, { col: 0x7a8890, b: 0 }); if (!thin && K.hi) for (let j = 0; j < l / 2.4; j++) K.box('coat', -l / 2 + 1.2 + j * 2.4, .6, s * (d / 2 + .1), .1, 1.1, .1, { col: ST, b: 0 }); }); for (let j = 0; j < (thin ? 2 : 3); j++) K.box('coat', 0, -.34, thin ? (j ? 1 : -1) * (d / 2 - .4) : (j - 1) * d * .36, l, .66, .34, { col: ST, b: 0 }); }
  both(s => { K.at(x + s * (w / 2 + .03), y, z, s * H2); K.box('coat', 0, .6, 0, d, 1.16, .08, { col: 0x6a5c54, b: .02 }); if (!thin) haz(K, 0, 1.0, .046, d, .26); });
  if (thin && w > 12) { K.at(x, y - .6, z); both(s => { const q = s * (d / 2 - .1), n = round(w / 2.6); for (let i = 0; i < n; i++) { const a = -w / 2 + i * w / n, c = a + w / n, up = i % 2; K.bar('coat', [a, up ? -1.1 : 0, q], [c, up ? 0 : -1.1, q], .12, { col: RU }); } K.bar('coat', [-w / 2 + .4, -1.1, q], [w / 2 - .4, -1.1, q], .16, { col: RU }); }); }
  const P = thin ? (w > 24 ? [-w / 6, w / 6] : w > 12 ? [0] : []).map(p => [p, 0]) : []; if (!thin) { const nx = max(2, round(w / 10)), nz = max(2, round(d / 11)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) P.push([-w / 2 + 1.8 + (w - 3.6) * i / (nx - 1), -d / 2 + 1.8 + (d - 3.6) * j / (nz - 1)]); } for (const [p, q] of P) pier(K, x + p, z + q, thin ? .95 : .85, thin ? y - 1.6 : y - .6); K.cast = true;
}
/** 橋頭門架 */
function portal(K, x, z, w, face, sign) {
  K.at(x, 0, z, H2); const W = w / 2 + .35; both(s => { K.box('coat', s * W, 2.2, 0, .34, 6.4, .34, { col: RU, b: .03 }); K.box('coat', s * W, 1.1, 0, .4, .7, .4, { col: YE, b: .03 }); haz(K, s * W, .55, .21, .36, .18); K.bar('coat', [s * W, 3.9, 0], [s * (W - 1), 5, 0], .14, { col: ST }); }); truss(K, [-W, 5.35, 0], [W, 5.35, 0], .8, RU, .16); both(s => K.box('neon', s * (W - .22), 2.9, 0, .03, 1.5, .06, { col: OR, k: 1.8, b: 0 })); K.box('coat', 0, 4.55, 0, W * 1.3, .1, .3, { col: DK }); K.box('neon', 0, 4.48, 0, W * 1.1, .04, .16, { col: WA, k: 2, b: 0 }); if (sign) both(f => { K.box('coat', 0, 3.95, f * .1, 2.7, .74, .08, { col: DK }); K.quad('mlit', 0, 3.95, f * .145, 2.56, .64, MK[sign], { ry: ry(f), k: .85 }); });
}
/** 橋：門架、欄杆燈、外側管線 */
function bridge(K, lv, b, signs) {
  const [x, z, w, d] = mid(b); portal(K, b.x0 + .3, z, d, 1, signs[0]); portal(K, b.x1 - .3, z, d, -1, signs[1]); K.at(x, 0, z); both(s => { const q = s * (d / 2 + .34); for (let i = 0; i < 3; i++) K.cyl(i === 1 ? 'paint' : 'steel', 0, -.2 - i * .26, q + s * .04 * i, .1 - i * .015, w, { axis: 'x', seg: 10, col: [0x8b959c, 0xa8321e, 0x6a7a84][i] }); const n = round(w / 3.4); for (let i = 0; i <= n; i++) K.box('coat', -w / 2 + .1 + (w - .2) * i / n, -.45, q - s * .06, .08, .8, .3, { col: DK, b: 0 }); const m = round(w / 5); for (let i = 1; i < m; i++) { const p = -w / 2 + i * w / m; K.box('coat', p, .74, s * (d / 2 + .02), .1, 1.5, .1, { col: DK }); K.box('coat', p, 1.52, s * (d / 2 - .1), .16, .1, .4, { col: YE }); K.box('neon', p, 1.46, s * (d / 2 - .12), .1, .02, .3, { col: WA, k: 2.6, b: 0 }); } });
  if (w > 12) { K.at(x, .022, z); both(s => K.quad('decal', 0, 0, s * (d / 2 - .42), w - 1, .12, D.yline, { rx: -H2 })); for (let i = 0; i < 2; i++) K.quad('magdecal', -w / 4 + i * w / 2, 0, 0, 2.6, .65, MK[i ? 'arrow' : 'walk'], { rx: -H2, ry: i ? 0 : -H2, k: .6 }); }
}

/* ---------- 牆與招牌 ---------- */
/** 從屋頂掛下來的隔牆（不碰地面）：下緣有桁架，兩端接大柱 */
function fascia(K, x, y0, sign, back) {
  K.at(x, 0, 0, -H2); const H = ROOF - y0, n = 8, w = 2 * (COL - .6) / n; for (let i = 0; i < n; i++) { const p = -COL + .6 + (i + .5) * w; K.box('rib', p, y0 + H / 2, 0, w - .06, H, .18, { col: i % 3 === 1 ? 0x7a5a48 : 0x68727a, b: 0 }); both(s => { K.box('coat', p, y0 + H - 2.0, s * .12, w - .9, 1.5, .08, { col: DK }); for (let j = 0; j < 4; j++) K.quad('mlit', p - w / 2 + .9 + (j + .5) * (w - 1.8) / 4, y0 + H - 2.0, s * .165, (w - 1.8) / 4 - .12, 1.24, MK['win' + (i * 5 + j * 3) % 3], { ry: ry(s), k: .7 + .25 * ((i * 5 + j * 3) % 4) / 4 }); K.box('coat', p - w / 2, y0 + H / 2, s * .14, .2, H, .14, { col: ST }); }); }
  both(s => { K.box('coat', 0, y0 + .12, s * .16, 2 * COL - 1, .34, .2, { col: YE, k: .85 }); haz(K, 0, y0 + .5, s * .1, 2 * COL - 1.4, .3, { ry: ry(s) }); }); truss(K, [-COL + .4, y0, 0], [COL - .4, y0, 0], .9, ST, .16);
  [[sign, 1], [back, -1]].forEach(([t, s]) => { if (!t) return; K.box('coat', 0, y0 + 2.6, s * .34, 10.4, 2.8, .3, { col: DK, b: .05 }); K.quad('mlit', 0, y0 + 2.6, s * .5, 10, 2.5, MK[t], { ry: ry(s), k: 1.05 }); both(p => { K.box('coat', p * 4, y0 + 4.5, s * .5, .1, 1.2, .5, { col: DK, b: 0 }); K.box('neon', p * 2.6, y0 + 4.22, s * .85, 3.6, .05, .1, { col: 0xfff0d8, k: 1.8, b: 0 }); }); });
}
/** 南北兩側：上半是浪板牆與百葉，下半敞開散熱，看得到熔岩洞 */
function sides(K) {
  K.cast = false; for (let i = 0; i < 16; i++) both(s => { const x = (BAY[i] + BAY[i + 1]) / 2; K.at(x, 0, s * (COL + .75), s > 0 ? PI : 0); K.box('rib', 0, 13.6, 0, 11.7, 6.6, .16, { col: i % 4 === 2 ? 0x74584a : 0x5e676e, b: 0 }); K.box('coat', 0, 10.3, .06, 11.8, .4, .36, { col: ST }); K.box('coat', 0, 12, .1, 11.8, .2, .2, { col: ST, b: 0 }); if (i % 3 !== 1) for (let j = 0; j < 9; j++) K.box('steel', 0, 14.1 + j * .22, .16, 8.6, .03, .22, { col: 0x5a544f, rx: .6, b: 0 }); else { K.box('coat', 0, 14.9, .1, 8.8, 2, .1, { col: DK }); for (let j = 0; j < 6; j++) K.quad('mlit', -3.6 + j * 1.44, 14.9, .16, 1.24, 1.7, MK['win' + (i + j * 2) % 3], { k: .6 + .15 * (j * 7 % 3) }); } both(q => K.bar('coat', [q * 5.6, 10.4, .1], [q * 2, 14, .1], .12, { col: ST })); }); K.cast = true;
}
/** 岩島上的遠方廠房：煙囪、儲槽、亮著的窗、接到主廠的管橋 */
function outworks(K, lv) {
  K.cast = false; K.flat = true; ISLES.forEach(([x, z, r, h], i) => {
    const R = rng(i * 17 + 5), y = LV + h - .3, f = z > 0 ? PI : 0, n = 4; K.at(x, y, z, f);
    for (let j = 0; j < n; j++) { const w = 3 + R() * 3.4, H = 4 + R() * 9, d = 3 + R() * 2.5, p = (j - (n - 1) / 2) * r * .36, q = -1 + R() * 2; K.box('rib', p, H / 2 - 1, q, w, H + 2, d, { col: [0x5a4a42, 0x4a4442, 0x6a4a38][R() * 3 | 0], b: 0 }); K.box('coat', p, H + .1, q, w + .3, .3, d + .3, { col: DK, b: 0 }); for (let a = 0; a < floor(H / 1.7); a++) for (let e = 0; e < floor(w / .9); e++) if (R() < .5) K.quad('neon', p - w / 2 + .55 + e * .9, 1 + a * 1.7, q + d / 2 + .02, .5, .7, [0, 0, 1, 1], { col: R() < .8 ? 0xffa050 : 0xffe0b0, k: .5 + R() * .8 }); }
    both(s => { const p = s * r * .52, H = 11 + R() * 9; K.cyl('concrete', p, H / 2, -2, .95, H, { rt: .62, seg: 14, col: 0x7a6256 }); for (const q of [.62, .78]) K.cyl('paint', p, H * q, -2, .82, .8, { rt: .78, seg: 14, col: 0xa8442a }); K.cyl('neon', p, H + .02, -2, .5, .06, { seg: 12, col: 0xff7a30, k: 2 }); K.box('neon', p, H + .4, -1.4, .16, .16, .16, { col: 0xff3020, k: 3 }); K.cyl('steel', p * .55, 1.6, 2.4, 1.3, 3.2, { seg: 16, col: 0x7a7068 }); K.ball('steel', p * .55, 3.1, 2.4, 1.28, { col: 0x7a7068 }); });
    // 管橋：從島接到主廠大柱
    const s = z > 0 ? 1 : -1, bx = BAY.reduce((a, c) => abs(c - x) < abs(a - x) ? c : a), Z0 = z - s * (r * .4), Z1 = s * (COL + 1), Y = 8.2; K.zone(x); for (const o of [-.5, 0, .5]) K.cyl('steel', bx + o * 1.1, Y + .3, (Z0 + Z1) / 2, .24, abs(Z0 - Z1), { axis: 'z', seg: 12, col: [0x8b7a70, 0xa8482a, 0x7a8088][(o + .5) * 2] }); both(q => truss(K, [bx + q * .95, Y, Z0], [bx + q * .95, Y, Z1], 1.1, ST, .14)); K.at(bx, 0, Z0); both(q => K.bar('coat', [q * 1.6, LV + 1, 0], [q * .9, Y, 0], .3, { col: ST })); });
  K.flat = false; K.cast = true;
}

/* ---------- 會動的大型設備 ---------- */
/** 天車：兩端走在柱子牛腿上的軌道，小車吊著東西 */
function cranes(K, lv) {
  K.cast = false; both(s => { for (let i = 4; i < 13; i++) { K.at((BAY[i] + BAY[i + 1]) / 2, 11.9, s * 23.1); K.box('coat', 0, 0, 0, 11.8, .1, .42, { col: YE, k: .8, b: 0 }); K.box('coat', 0, -.3, 0, 11.8, .56, .12, { col: ST, b: 0 }); K.box('coat', 0, -.6, 0, 11.8, .08, .36, { col: ST, b: 0 }); K.box('steel', 0, .1, 0, 11.8, .1, .1, { col: LT, b: 0 }); } for (let i = 4; i < 14; i++) { K.at(BAY[i], 11.2, s * 23.5); K.box('coat', 0, -.25, s * .3, .5, .5, 1.6, { col: ST }); } }); K.cast = true;
  const beam = sub(lv, k => { both(s => { k.box('paint', s * .9, 0, 0, .4, .95, 46, { col: YE, b: 0 }); k.box('coat', s * .9, .5, 0, .56, .08, 46, { col: DK, b: 0 }); k.box('paint', 0, -.1, s * 23.1, 3.2, .5, .5, { col: YE }); both(p => k.cyl('steel', p * 1.2, -.3, s * 23.1, .22, .2, { axis: 'z', seg: 14, col: LT })); }); k.quad('decal', 1.12, 0, 0, 5, .6, D.hazard, { ry: H2 }); k.quad('decal', -1.12, 0, 0, 5, .6, D.hazard, { ry: -H2 }); }), trol = sub(lv, k => { k.box('coat', 0, .7, 0, 2.5, .3, 1.8, { col: DK, b: .04 }); k.cyl('steel', 0, 1.1, 0, .42, 1.4, { axis: 'x', seg: 18, col: 0x6a7680 }); k.box('paint', .9, 1.1, .5, .5, .6, .6, { col: 0x3a5a78, b: .05 }); });
  const hook = (load, L) => sub(lv, k => { both(s => both(q => k.cyl('steel', s * .22, L / 2 + .6, q * .12, .018, L, { seg: 5, col: 0x3a4046 }))); k.box('coat', 0, .5, 0, .7, .5, .44, { col: YE, b: .06 }); k.quad('decal', 0, .5, .23, .6, .2, D.hazard); k.ring('steel', 0, .06, 0, .18, .06, { rx: 0, col: LT }); load(k); });
  const engine = k => { both(s => k.bar('steel', [0, 0, 0], [s * 1.1, -1.1, 0], .04, { col: DK })); k.box('steel', 0, -1.2, 0, 2.6, .16, .3, { col: YE }); k.cyl('steel', 0, -2.1, 0, .62, 2.3, { axis: 'x', seg: 22, col: 0x8b959c }); for (const x of [-.8, 0, .8]) k.ring('coat', x, -2.1, 0, .65, .06, { rx: 0, ry: H2, col: DK }); k.cyl('coat', 1.3, -2.1, 0, .42, .4, { axis: 'x', seg: 18, col: DK }); both(s => k.bar('steel', [s * .8, -1.2, 0], [s * .8, -1.5, 0], .06, { col: DK })); };
  // 鋼水包：耐火桶、紅熱的內部
  const ladle = k => { both(s => { k.bar('coat', [0, -.1, 0], [0, -.9, s * 1.1], .1, { col: DK }); k.box('coat', 0, -1.6, s * 1.16, .3, 1.6, .12, { col: DK }); k.cyl('steel', 0, -2.3, s * 1.1, .2, .3, { axis: 'z', seg: 14, col: LT }); }); k.cyl('coat', 0, -2.6, 0, .82, 1.9, { rt: 1.02, seg: 24, open: true, col: 0x6a4a3c }); k.cyl('coat', 0, -3.5, 0, .82, .1, { seg: 24, col: 0x4a342c }); for (const y of [-1.8, -2.5, -3.2]) k.ring('steel', 0, y, 0, 1.0 - (y + 1.8) * -.11, .06, { col: 0x4a4440 }); k.cyl('neon', 0, -1.85, 0, .94, .06, { seg: 24, col: 0xff8a24, k: 3 }); };
  for (const [x0, x1, Z, sp, ph, load, L] of [[-19.5, 13, 15, .055, 0, engine, 3.4], [35.5, 59, -5, .05, 2, ladle, 1.4]]) { const g = new THREE.Group(), tr = new THREE.Group(), h = hook(load, L); h.position.y = -L - .9; tr.add(trol.clone(), h); g.add(beam.clone(), tr); g.position.set(x0, 12.25, 0); lv.g.add(g); lv.anim.push(t => { const a = t * sp + ph; g.position.x = (x0 + x1) / 2 + sin(a) * (x1 - x0) / 2; tr.position.z = Z > 0 ? sin(a * 1.7 + 1) * Z : -13 + sin(a * 1.3) * 5; h.rotation.x = cos(a * 1.7 + 1) * .02; h.rotation.z = -cos(a) * .012; }); }
}
/** 吊掛輸送線：一具具巡邏兵外殼繞著組裝廠走 */
function shells(K, lv) {
  const X0 = -17.4, X1 = 12, Z = 9.4, r = 2.4, Y = 6.6, sx = X1 - X0 - 2 * r, sz = 2 * Z - 2 * r, q = PI * r / 2, LEN = 2 * (sx + sz + 2 * q);
  const at = s => { s = (s % LEN + LEN) % LEN; const legs = [[sx, u => [X0 + r + u, -Z, 0]], [q, u => { const a = u / r; return [X1 - r + sin(a) * r, -Z + r - cos(a) * r, a]; }], [sz, u => [X1, -Z + r + u, H2]], [q, u => { const a = u / r; return [X1 - r + cos(a) * r, Z - r + sin(a) * r, H2 + a]; }], [sx, u => [X1 - r - u, Z, PI]], [q, u => { const a = u / r; return [X0 + r - sin(a) * r, Z - r + cos(a) * r, PI + a]; }], [sz, u => [X0, Z - r - u, PI + H2]], [q, u => { const a = u / r; return [X0 + r - cos(a) * r, -Z + r - sin(a) * r, PI + H2 + a]; }]]; for (const [l, f] of legs) { if (s <= l) return f(s); s -= l; } return [X0 + r, -Z, 0]; };
  K.cast = false; K.zone(0); const n = 84; for (let i = 0; i < n; i++) { const a = at(i * LEN / n), b = at((i + 1) * LEN / n); K.bar('coat', [a[0], Y, a[1]], [b[0], Y, b[1]], .14, { h: .2, col: YE, k: .8 }); K.bar('steel', [a[0], Y - .14, a[1]], [b[0], Y - .14, b[1]], .07, { col: LT }); } for (let i = 0; i < 18; i++) { const a = at(i * LEN / 18 + 1); K.bar('steel', [a[0], Y, a[1]], [a[0], 14.8, a[1]], .045, { col: DK }); K.box('coat', a[0], Y + .16, a[1], .3, .12, .3, { col: DK }); } K.cast = true;
  // 吊架：橫桿與兩支夾臂扣住肩膀，掛著真的外殼，組裝程度不一
  const hook = sub1(lv, k => { k.cyl('steel', 0, -.14, 0, .03, .3, { seg: 6, col: DK }); k.cyl('coat', 0, .06, 0, .08, .16, { axis: 'z', seg: 12, col: DK }); k.box('steel', 0, -.3, 0, .08, .07, .78, { col: YE }); k.box('coat', 0, -.2, 0, .16, .12, .2, { col: DK, b: .02 }); both(s => { k.box('steel', 0, -.52, s * .36, .05, .46, .035, { col: LT }); k.bar('steel', [0, -.74, s * .36], [0, -.78, s * .17], .04, { col: LT }); k.box('coat', 0, -.3, s * .36, .11, .11, .06, { col: DK }); }); });
  const N = lv.mobile ? 12 : 26, e = new THREE.Euler(), pos = (i, t, m, d, r) => { const a = at(i * LEN / N + t * .42), w = sin(t * 1.1 + i * 1.9) * .025; return m.makeRotationFromEuler(e.set(r ? 0 : w, -a[2] + r, r ? w : w * .6, 'YXZ')).setPosition(a[0], Y - .2 - d, a[1]); };
  flock(lv, hook, N, (i, t, m) => pos(i, t, m, 0, 0)); const SET = [['torso'], ['torso', 'head'], ['torso', 'armL', 'armR'], ['torso', 'armL', 'armR', 'head'], KINDS]; for (const k of KINDS) for (const st of [0, 2]) addPart(lv, k, N, (i, t, m) => { const q = i * 3 % 5; if (!SET[q].includes(k) || (q < 1 ? 2 : 0) !== st) return false; pos(i, t, m, 2.2, H2); }, { stage: st });
}
/** 升降梯：井架從熔岩一路到地面，車廂慢慢上下 */
function lift(K, lv) {
  const X = 47, Z = 22.4, w = 2.5, d = 1.9; both(s => pier(K, X + s * 2, Z + 1.2, .8, -.9)); K.at(X, 0, Z); K.box('coat', 0, -.7, 0, 6, .5, 4.4, { col: ST }); both(s => both(q => { K.box('coat', s * w, 7.8, q * d, .26, 18.4, .26, { col: RU, b: .02 }); })); for (let i = 0; i < 9; i++) { const y = .1 + i * 2; if (y > 4 || i === 0) both(q => K.box('coat', 0, y, q * d, 2 * w, .16, .16, { col: ST, b: 0 })); both(s => { K.box('coat', s * w, y, 0, .16, .16, 2 * d, { col: ST, b: 0 }); K.bar('coat', [s * w, y, -d], [s * w, y + 2, d], .09, { col: ST }); }); if (y > 4) K.bar('coat', [-w, y, -d], [w, y + 2, -d], .09, { col: ST }); K.bar('coat', [-w, y, d], [w, y + 2, d], .09, { col: ST }); }
  both(s => { K.box('steel', s * (w - .2), 7.8, 0, .12, 18.4, .16, { col: LT, b: 0 }); K.cyl('steel', s * .5, 8, 1.5, .03, 18, { seg: 6, col: DK }); }); K.box('coat', 0, 16.2, 0, 5.6, .5, 4.4, { col: ST }); K.cyl('steel', 0, 15.6, 1.2, .7, .3, { axis: 'x', seg: 24, col: 0x6a7680 });
  // 正面：門框、欄門、招牌
  K.at(X, 0, Z - d - .16, PI); both(s => { K.box('coat', s * 2.35, 1.7, 0, .7, 3.4, .3, { col: YE, k: .85, b: .04 }); haz(K, s * 2.35, .4, .16, .68, .3); K.box('neon', s * 1.96, 1.7, .16, .05, 2.9, .03, { col: 0xffd060, k: 1.8, b: 0 }); }); K.box('coat', 0, 3.7, 0, 5.4, .8, .36, { col: DK, b: .05 }); K.quad('mlit', 0, 4.95, .2, 3.2, 1.6, MK.lift, { k: 1.1 }); K.box('coat', 0, 4.95, .1, 3.4, 1.8, .16, { col: DK, b: .04 }); K.quad('mlit', 0, 3.7, .19, 2.6, .65, MK.liftS, { k: .95 }); for (let i = 0; i <= 15; i++) K.box('steel', -1.88 + i * .25, 1.4, .02, .035, 2.8, .035, { col: LT, b: 0 }); for (const y of [.1, 1.1, 2.1, 2.8]) K.box('steel', 0, y, .02, 3.8, .07, .05, { col: LT, b: 0 }); K.box('steel', 0, 1.1, .08, .06, .5, .06, { col: YE }); K.box('coat', 2.35, 1.35, .2, .34, .6, .1, { col: DK, b: .02 }); K.quad('mlit', 2.35, 1.35, .256, .26, .26, MK.panel, {}); K.at(X, .03, 19); K.quad('decal', 0, 0, 0, 4.4, .5, D.hazard, { rx: -H2 }); K.quad('magdecal', 0, 0, -1.4, 1.7, .85, MK.noT, { rx: -H2, ry: PI });
  const car = sub(lv, k => { k.box('steel', 0, .08, 0, 4.3, .16, 3.2, { col: 0x6a7076 }); k.box('steel', 0, 2.75, 0, 4.3, .14, 3.2, { col: 0x5a6066 }); both(s => { k.box('paint', s * 2.1, 1.4, 0, .08, 2.6, 3.2, { col: 0xb08a5a }); k.box('steel', s * 1.98, 1.05, 0, .05, .08, 3, { col: LT }); }); k.box('paint', 0, 1.4, 1.56, 4.2, 2.6, .08, { col: 0xb08a5a }); k.box('neon', 0, 2.66, 0, 2.6, .04, .9, { col: 0xffd890, k: 2.2, b: 0 }); k.quad('mlit', 0, 1.8, 1.51, 1.7, .425, MK.slogan, { ry: PI }); k.box('coat', 0, 3, 0, 1.2, .4, .8, { col: DK }); }); car.position.set(X, 0, Z); lv.g.add(car); lv.anim.push(t => { const q = t % 60, e = q < 26 ? 0 : q < 38 ? (q - 26) / 12 : q < 44 ? 1 : q < 56 ? 1 - (q - 44) / 12 : 0; car.position.y = 11.5 * e * e * (3 - 2 * e); });
}

/** 地面：車道線、區號、機台外框、人行道 */
function markings(K, lv) {
  const Q = (n, x, z, w, h, a = -H2, o = {}) => { K.at(x, .021, z); K.quad('magdecal', 0, 0, 0, w, h, MK[n], { rx: -H2, ry: n === 'arrow' ? 0 : a, k: .6, ...o }); }, L = (x, z, w, d, n = 'yline') => { K.at(x, .02, z); K.quad('decal', 0, 0, 0, max(w, d), min(w, d), D[n], { rx: -H2, ry: w > d ? 0 : H2 }); };
  for (const b of lv.level.boxes) if (/machine|furnace|belt|line|jig/.test(b.f || '')) { const [x, z, w, d] = mid(b), W = w + 1.5, Z = d + 1.5; both(s => { const n = max(1, round(W / 5)); for (let i = 0; i < n; i++) L(x - W / 2 + (i + .5) * W / n, z + s * Z / 2, W / n, .16); L(x + s * W / 2, z, .16, Z); }); }
  Q('a1', -14, -8.9, 2, 2); Q('a2', 2, 8.6, 2, 2); Q('b1', 34.6, 1.6, 2, 2); Q('walk', -62.8, 1.1, 4, 1); Q('arrow', -54.5, -8.5, 2.6, 1.3); Q('arrow', -54.6, 5, 2.6, 1.3, -H2, { col: 0xffc83a }); Q('arrow', 13.2, 7.5, 2.4, 1.2); Q('arrow', 13.4, -10, 2.4, 1.2, -H2, { col: 0xffc83a }); Q('arrow', 58.5, 0, 2.6, 1.3); Q('walk', -19.2, -8.5, 3.6, .9); Q('walk', 77.6, 0, 4, 1); Q('qc', 77.8, 6, 5, 1.25);
  for (const [x, a, c] of [[-1, -3.2, 1], [-1, 1, 1]]) { for (let i = 0; i < 9; i++) L(-20 + i * 4.1, a, 3.8, .12, 'line'); } for (const z of [6.6, -6.6]) for (let i = 0; i < 9; i++) L(76 + i * 4.1, z, 3.8, .12, 'line');
  // 地面設施：排水格柵、搬運車的磁軌、錨板、伸縮縫
  const drain = (x, z, L, ax) => { K.at(x, 0, z, ax ? 0 : H2); K.box('plain', 0, .005, 0, L, .012, .46, { col: 0x101214, b: 0 }); both(s => K.box('steel', 0, .012, s * .25, L, .02, .05, { col: 0x7a848c, b: 0 })); const n = round(L / .16); if (K.hi) for (let i = 0; i < n; i++) K.box('steel', -L / 2 + (i + .5) * L / n, .012, 0, .05, .018, .46, { col: 0x59636c, b: 0 }); }, track = pts => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; K.zone((a + c) / 2); both(s => { const q = a === c ? [s * .16, 0] : [0, s * .16]; K.bar('steel', [a + q[0], .008, b + q[1]], [c + q[0], .008, d + q[1]], .06, { h: .012, col: 0x8b959c }); }); K.bar('neon', [a, .008, b], [c, .008, d], .025, { h: .01, col: 0x3ac0f0, k: .9 }); } };
  K.flat = true; drain(-3, -9.4, 34, 1); drain(-3, 17.2, 26, 1); drain(47, -5.6, 26, 1); drain(93, 10.2, 38, 1); drain(93, -10.2, 38, 1); drain(-60, 9.2, 18, 1); track([[-20.4, .2], [6.9, .2], [6.9, 10.4]]); track([[79, 16.6], [104.5, 16.6], [104.5, 3.2]]); K.flat = false; for (const [x, z] of [[-18, -1], [6, 5], [12, -14], [40, 1], [56, -4], [44, 9], [78, -5], [89, 5], [100, -3.4], [109, 10]]) { K.at(x, 0, z); K.box('steel', 0, .008, 0, 1.1, .014, 1.1, { col: 0x59636c, b: 0 }); both(s => both(q => K.cyl('steel', s * .44, .018, q * .44, .04, .014, { seg: 8, col: LT }))); K.box('plain', 0, .018, 0, .3, .006, .07, { col: DK, b: 0 }); }
  const R = rng(5); for (const b of lv.level.boxes) if (b.slab && b.z1 - b.z0 > 12) for (let i = 0; i < (b.x1 - b.x0) * (b.z1 - b.z0) / 110; i++) { K.at(b.x0 + 2 + R() * (b.x1 - b.x0 - 4), .018, b.z0 + 2 + R() * (b.z1 - b.z0 - 4), R() * 6); K.quad('decal', 0, 0, 0, 1.6 + R() * 2.6, 1.4 + R() * 2.4, D.stain, { rx: -H2 }); }
}

export function dressMagma(K, lv) {
  // 隔著兩個廠區、又被牆擋住的東西整區不畫：在組裝廠不畫生產線，在生產線不畫入口
  let far = null; lv.anim.push((t, dt, cam) => { if (!far) { far = [[], []]; lv.g.traverse(o => { const m = /^kit .*?([03])c?$/.exec(o.name || ''); if (m) far[+m[1] ? 1 : 0].push(o); }); } const in5 = abs(cam.z) < 24, a = !(in5 && cam.x > 34), b = !(in5 && cam.x < 12); for (const o of far[0]) o.visible = a; for (const o of far[1]) o.visible = b; });
  lv.softTex ||= radial(); K.numUV = D.n7; const B = lv.level.boxes, slabs = B.filter(b => b.slab); river(lv, LV); cavern(lv, LV); cinders(lv); dust(lv, 0xffc090, .22);
  for (const b of slabs) under(K, lv, b); for (let i = 0; i < BAY.length; i++) both(s => column(K, BAY[i], s, i)); sides(K); outworks(K, lv);
  bridge(K, lv, slabs[1], ['load', 'hot']); bridge(K, lv, slabs[3], ['load', 'liftS']); bridge(K, lv, slabs[5], ['hot', 'line']);
  fascia(K, -50.6, 9.6, null, 'gate'); fascia(K, -22.6, 8.6, 'asm', null); fascia(K, 16.6, 8.6, null, 'asm'); fascia(K, 31.4, 9.4, 'liftS', null);
  // 門牆上半：接到屋頂的浪板、高窗、立柱、後斜撐
  K.at(-76.3, 0, 0, H2); for (let i = 0; i < 6; i++) { const x = -10 + i * 4; K.box('rib', x, 14, 0, 3.9, 6, .3, { col: i % 3 === 1 ? 0x74584a : 0x5e676e, b: 0 }); K.box('coat', x, 14.2, .17, 3.1, 1.7, .08, { col: DK, b: 0 }); for (let j = 0; j < 4; j++) K.quad('mlit', x - 1.08 + j * .72, 14.2, .22, .66, 1.4, MK['win' + (i + j) % 3], { k: .7 }); }
  for (let i = 0; i <= 6; i++) { const x = -12 + i * 4; K.box('coat', x, 14, .1, .3, 6, .6, { col: ST }); K.box('coat', x, 11.1, .16, .5, .5, .5, { col: DK, b: 0 }); K.bar('coat', [x, 16.6, .3], [x, 13.4, .3], .1, { col: ST }); K.bar('coat', [x, 12, .3], [x, 16.7, 3.2], .14, { col: RU }); } K.box('coat', 0, 11.1, .2, 24.6, .4, .5, { col: YE }); K.box('coat', 0, 16.8, .1, 24.6, .4, .6, { col: ST });
  lamps(K, lv); cranes(K, lv); shells(K, lv); lift(K, lv); markings(K, lv);
  // 欄杆：踢腳板、立柱底座
  for (const b of B) if (b.m === 'rail') { const [x, z, w, d] = mid(b), ax = w > d, L = max(w, d); K.at(x, b.y0, z, ax ? 0 : H2); K.box('coat', 0, .09, 0, L, .16, .05, { col: YE, k: .85, b: 0 }); const n = max(1, round(L / 1.6)); for (let i = 0; i <= n; i++) K.box('coat', -L / 2 + L * i / n, .03, 0, .16, .06, .16, { col: DK, b: 0 }); if (K.hi) for (let i = 0; i < n; i += 2) K.box('steel', -L / 2 + L * (i + .5) / n, .5, 0, L / n - .2, .7, .015, { col: 0x59524e, b: 0 }); }
  // 平台邊緣往上的熱光
  const S = []; for (const b of slabs) { const o = .5; S.push([b.x0, b.z0 - o, b.x1, b.z0 - o, 4.8, .7], [b.x0, b.z1 + o, b.x1, b.z1 + o, 4.8, .7]); if (b.z1 - b.z0 > 12) S.push([b.x0 - o, b.z0, b.x0 - o, b.z1, 4.8, .7], [b.x1 + o, b.z0, b.x1 + o, b.z1, 4.8, .7]); } shine(lv, S);
  magmaDetail(K, lv);
}
