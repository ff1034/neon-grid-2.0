// 第 12 章「主格」的記憶碎片：把前 11 章做好的真實道具搬進格網，立在原本的地面上，邊緣崩解成方塊
import * as THREE from 'three';
import { Kit, DECAL as D } from './kit.js';
import { GRID_PROPS } from './gridprops.js';
import { ARENA_PROPS } from './arenaprops.js';
import { SKY_PROPS } from './skyprops.js';
import { MAGMA_PROPS } from './magmaprops.js';
import { FORGE_PROPS } from './forgeprops.js';
import { COAST_PROPS } from './coastprops.js';
import { DEEP_PROPS } from './deepprops.js';
import { LOCK_PROPS } from './lockprops.js';
import { STREET_GEAR } from './streetgear.js';
import { RAIN_PROPS } from './rainprops.js';
import { AIR_PROPS } from './airprops.js';
import { TOWER_PROPS } from './towermore.js';
import * as PR from './props.js';
import * as TH from './themes.js';
import { screen } from './arenafx.js';
import { pools } from './forgefx.js';
import { MEM, NK, rng } from './nullafx.js';
const { PI, abs, cos, sin, max, min, round, floor } = Math, H2 = PI / 2;
const PA = { coat: 'paint', metal: 'sdeck' }, FINE = { ...PA, plain: 'gel', cloth: 'weave', steel: 'brush' };
/** 各章的道具表，與那一章慣用的材質替換 */
const FROM = { rain: [{ ...RAIN_PROPS, ...STREET_GEAR }, { klit: 'rlit', kdec: 'rdec', nlitL: 'nlitR' }], lock: [{ ...LOCK_PROPS, ...STREET_GEAR }, { room: 'roomL', lit: 'litD' }], grid: [GRID_PROPS], arena: [ARENA_PROPS, { coat: 'paint', metal: 'stage' }], sky: [SKY_PROPS, PA], magma: [MAGMA_PROPS], forge: [FORGE_PROPS], coast: [COAST_PROPS, { ...PA, wood: 'oak', concrete: 'cast' }], deep: [DEEP_PROPS], rail: [AIR_PROPS, FINE], tower: [TOWER_PROPS, FINE] };
/** 用指定章節的道具與材質畫一個方塊 */
export function mem(K, b, lv) {
  if (b.vh) b = { ...b, y1: b.y0 + b.vh }; const [P, al] = FROM[b.th], f = P[b.p] || PR[b.p] || TH.PROPS[b.p], a0 = K.alias; if (!f) throw new Error('mem ' + b.th + '.' + b.p); K.alias = al; f(K, b, lv); K.alias = a0;
}
/** 記憶的地面：中間完整，邊緣一塊塊剝落。m 材質、c 顏色 */
export function patch(K, m, x, z, w, d, c = 0xffffff, o = {}) {
  const R = rng(x * 3.1 + z * 7.7 + 5), s = o.s || .5, y = o.y || 0, cast = K.cast; K.cast = false; K.at(x, y, z); K.box(m, 0, .006, 0, w, .012, d, { col: c, b: 0 }); const nx = round(w / s), nz = round(d / s), t = (i, j, k) => { const h = .012 + (k > 1 ? R() * .05 : R() * .014), q = s * (k > 1 ? .28 + R() * .5 : .97); K.box(m, (i + .5) * s - w / 2 + (k > 1 ? (R() - .5) * .3 : 0), h / 2, (j + .5) * s - d / 2 + (k > 1 ? (R() - .5) * .3 : 0), q, h, q, { col: c, k: .82 + R() * .3, b: 0, ry: k > 1 ? R() * .6 : 0 }); };
  for (let k = 1; k <= 3; k++) { const p = [0, .72, .40, .16][k]; for (let i = -k; i < nx + k; i++) for (const j of [-k, nz + k - 1]) if (R() < p) t(i, j, k); for (let j = -k + 1; j < nz + k - 1; j++) for (const i of [-k, nx + k - 1]) if (R() < p) t(i, j, k); } K.cast = cast;
}
/** 刻在地板上的章名 */
export const tag = (K, i, x, z, w, ry) => { const c = K.cast; K.cast = false; K.at(x, .018, z, ry); K.quad('ndec', 0, 0, 0, w, w * 160 / 1024, NK['m' + i], { rx: -H2 }); K.cast = c; };

/* ================= 場外的大型切片：每一座都是獨立群組，可以傾斜、漂浮 ================= */
const bx = (th, p, x, z, w, d, h, o = {}) => { const y = o.y || 0; return { th, p, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y, y1: y + h, m: 'coat', a: 0, f: p, ...o }; };
/** 切片的基座：地面、斷面的地層、往下垂的碎塊 */
function slab(K, m, w, d, c, o = {}) {
  const R = rng(w * 13 + d * 5 + (o.q || 1)); K.at(0, 0, 0); K.box(m, 0, -.06, 0, w, .12, d, { col: c, b: 0 }); const L = o.l || [[.34, 0x59626c], [.5, 0x424a54], [.4, 0x737c88]]; let y = -.12; L.forEach(([h, q], i) => { K.box('concrete', 0, y - h / 2, 0, w - .10 - i * .22, h, d - .10 - i * .22, { col: q, b: 0 }); y -= h; });
  const n = K.hi ? 90 : 26; for (let i = 0; i < n; i++) { const a = (R() - .5) * (w - 1.4), b = (R() - .5) * (d - 1.4), f = 1 - max(abs(a) / w, abs(b) / d) * 1.7, h = .5 + R() * 3.4 * f, s = .5 + R() * 1.5; K.box('concrete', a, y - h / 2, b, s, h, s, { col: L[i % L.length][1], k: .75 + R() * .4, b: 0 }); if (i % 5 === 0) K.box('neon', a + s / 2 + .004, y - h * .4, b, .006, h * .5, .03, { col: 0x6ac8f0, k: 1.1, b: 0 }); }
  for (let i = 0; i < (K.hi ? 70 : 20); i++) { const e = R() < .5, s = .22 + R() * .5, u = R() - .5, q = R() < .5 ? 1 : -1; if (e && q > 0 && abs(u * w) < 4.2) continue; K.box(i % 3 ? m : 'concrete', e ? u * w : q * (w / 2 + .1 + R() * .7), -.10 - R() * .7, e ? q * (d / 2 + .1 + R() * .7) : u * d, s, s * .6, s, { col: c, k: .8 + R() * .3, b: 0, ry: R() * .5 }); }
}
/** 老街的一段樓面：一樓店面、樓上窗戶、招牌、冷氣、鐵窗 */
function house(K, x, z, w, h, sd, wall = 'plaster', col = 0xffffff) {
  const R = rng(sd * 17 + 3), n = max(1, round(w / 2.6)), cw = w / n; K.at(x, 0, z); K.box(wall, 0, h / 2, -1, w, h, 2, { col, b: 0 }); K.box('concrete', 0, h + .12, -.9, w + .2, .24, 2.3, { col: 0x8a9096, b: .02 });
  for (let i = 0; i < n; i++) { const X = -w / 2 + (i + .5) * cw; K.quad('room', X, 1.42, .02, cw - .5, 2.2, [0, 0, 1, 1], { raw: [R() * .5 + .01, cw - .5, 2.2] }); for (const s of [-1, 0, 1]) K.box('steel', X + s * (cw - .5) / 2, 1.42, .05, .06, 2.3, .09, { col: 0x2a2f34, b: 0 }); K.box('coat', X, .16, .06, cw - .4, .32, .12, { col: 0x30363c }); K.box('plain', X, 2.92, .12, cw - .3, .52, .16, { col: 0x15181c, b: .02 }); K.quad('lit', X, 2.92, .205, cw - .42, .44, D['h' + (R() * 6 | 0)], { k: 1.15 }); K.box('coat', X, 3.3, .5, cw - .1, .06, 1.0, { col: [0x7a2c26, 0x2c5a50, 0x8a6a2c][R() * 3 | 0], rx: .22, b: 0 });
    for (let y = 4.6; y < h - .9; y += 2.6) { const g = R(), ww = min(1.7, cw - .7); if (g < .75) K.quad('room', X, y, .02, ww, 1.4, [0, 0, 1, 1], { raw: [R() * .9 + .02, ww, 1.4] }); else K.quad('glass', X, y, .02, ww, 1.4, [0, 0, 1, 1], { col: 0x141a22 }); K.box('concrete', X, y - .78, .10, ww + .2, .09, .24, { col: 0x9aa0a6, b: 0 }); for (const e of [-1, 1]) K.box('steel', X + e * ww / 2, y, .04, .06, 1.46, .08, { col: 0x3a4046, b: 0 }); if (g < .4) { for (let j = 0; j <= 6; j++) K.box('steel', X - ww / 2 - .06 + j * (ww + .12) / 6, y, .36, .018, 1.5, .018, { col: 0x6a7278, b: 0 }); for (const e of [-.74, -.3, .3, .74]) K.box('steel', X, y + e, .36, ww + .14, .018, .018, { col: 0x6a7278, b: 0 }); } else if (g < .7) { K.box('coat', X + ww * .2, y - 1.15, .30, .82, .56, .42, { col: 0xc8ccc8, b: .02 }); K.ring('steel', X + ww * .2, y - 1.15, .515, .20, .012, { rx: 0 }); } } }
  const u = w / 2 - .1, v = 'v' + (R() * 8 | 0); K.box('plain', u, 5.4, .62, .14, 2.9, .82, { col: 0x12151a, b: .02 }); for (const s of [1, -1]) K.quad('lit', u + s * .074, 5.4, .62, .74, 2.8, D[v], { ry: s * H2, k: 1.25 });
}
const lampGlow = (lv, x, y, z, c, k = 60) => { (lv.src2 ||= []).push([x, y, z, c, k]); (lv.glow ||= []).push([x, y, z, 1.6, c, 0]); };
/** 11 座切片。座標是切片自己的：x 橫向、+z 朝向玩家 */
export const SETS = [
  { m: 'asphalt', c: 0x8a8f98, w: 19, d: 13, b: K => { house(K, -5.6, -4.4, 7.4, 9.4, 1); house(K, 2.2, -4.4, 7.6, 12, 4, 'brick'); }, l: [['rain', 'bus', 3.4, .4, 10.6, 2.7, 3.1], ['rain', 'stall', -6.4, .8, 3.4, 2.1, .95, { stall: true }], ['rain', 'claw', -4.6, -2.8, 3.2, 1.05, 1.95], ['rain', 'vend', 2.4, -3.4, 2.1, .85, 2], ['rain', 'dine', -5.8, 4.2, 3, 1.4, .76], ['rain', 'scooter', 2.6, 4.4, 4.4, 1.7, 1.15], ['rain', 'lightbox', -8.4, 3.6, 1.4, .4, 2.4], ['rain', 'recycle', 7.6, -3.2, 3.4, 1.1, 1.35]], g: [[-6.4, 2.6, 1.6, 0xffb060, 70], [2.4, 2.9, -2.4, 0xff5a9a, 50]] },
  { m: 'floor', c: 0x8a9098, w: 19, d: 13, l: [['grid', 'reactor', 0, -2.4, 7, 7, 15.5], ['grid', 'trafo', -6.6, -3.4, 5, 3.4, 3.2], ['grid', 'trafo', 6.8, -3.4, 4, 3, 2.8], ['grid', 'cable', -7, 2.6, 3, 3, 2.2], ['grid', 'console', 0, 4.2, 3, 1.4, 1.1], ['grid', 'rack', 6.2, 1.8, 6, 1.6, 2.6]], g: [[0, 5, 1.6, 0x5ac8ff, 90], [-6, 3.6, 0, 0xffd23a, 50]] },
  { m: 'stage', c: 0x9a92b0, w: 19, d: 13, b: (K, lv) => { K.at(0, 0, 0); for (const s of [-1, 1]) { K.box('steel', s * 8.2, 4.6, -4.6, .5, 9.2, .5, { col: 0x30343c, b: .02 }); for (let i = 0; i < 9; i++) K.bar('steel', [s * 8.0, i, -4.35], [s * 8.4, i + 1, -4.35], .05, { col: 0x8a9098 }); } K.box('steel', 0, 9.1, -4.6, 17, .5, .5, { col: 0x30343c, b: .02 }); K.box('plain', 0, 6.1, -4.75, 14.2, 5.0, .3, { col: 0x101216, b: .03 }); screen(lv, 0, 6.1, -4.58, 13.8, 4.6, 0); for (let i = 0; i < 9; i++) { const X = -6.8 + i * 1.7; K.box('plain', X, 8.72, -4.1, .3, .34, .5, { rx: .5, col: 0x15181c, b: .03 }); K.cyl('neon', X, 8.55, -3.86, .12, .02, { axis: 'z', seg: 14, col: [0xff6ab8, 0x8fa8ff, 0xfff0dc][i % 3], k: 2, rx: 2.0 }); } }, l: [['arena', 'cover', -5, 2.8, 4, .6, 1.1], ['arena', 'cover', 5, 2.8, 4, .6, 1.1], ['arena', 'cases', -6.8, -1.6, 3, 1.6, 2.2], ['arena', 'cases', 6.8, -2.6, 2.3, 1.2, 2.2], ['arena', 'cryo', -1.6, 1, 2.4, 1.1, 1.15], ['arena', 'gurney', 1.6, .6, 2.2, .95, 1], ['arena', 'cases', 1.4, -3, 4, 1.4, 1.6], ['arena', 'cases', 7.6, .4, 2, 1.4, 1.6]], g: [[-4, 6, -1, 0xff4fa8, 110], [4, 6, -1, 0x8f9cff, 110]] },
  { m: 'sdeck', c: 0xb0bac4, w: 21, d: 14, l: [['sky', 'ship', 0, -1.2, 18, 11, 6], ['sky', 'battery', -7.6, 5.2, 3.2, .9, 1.7], ['sky', 'dronerack', 7.2, 5.4, 3.4, 1, 1.5], ['sky', 'antenna', -8.6, -5, 2.6, 2.6, 7], ['sky', 'genset', 2, 5.8, 2.6, 1.1, 1.4]], g: [[0, 5, 5, 0xffd8a8, 80]] },
  { m: 'plate', c: 0x9a7a68, w: 20, d: 14, b: (K, lv) => { K.at(0, 0, 0); K.box('concrete', 3.6, .10, 4.4, 9.4, .20, 3.6, { col: 0x3a2a24, b: .03 }); pools(lv, [[3.6, .215, 4.4, 8.6, 2.8]]); }, l: [['magma', 'furnace', 0, -2.6, 8, 8, 9], ['magma', 'machine', -7.2, -3.4, 5, 3.4, 3.4], ['magma', 'ingots', -5.2, 4.6, 3.4, 1.5, 1.2, { cool: 1 }], ['magma', 'tank', 8.2, -3.2, 1.5, 4.2, 2.6], ['magma', 'agv', -8.2, 1.4, 1.9, 1.2, 1.3], ['magma', 'nest', -8.4, 5.2, 2, 2.4, .9, { open: 1 }]], g: [[3.6, 1.6, 4.4, 0xff6a1a, 160], [0, 4, 2.4, 0xff8a30, 120]] },
  { m: 'epoxy', c: 0x7a868c, w: 20, d: 14, l: [['forge', 'tank', -6.6, -3.4, 5, 5, 6, { n: 2 }], ['forge', 'silo', 0, -4.4, 2.64, 2.6, 5.4], ['forge', 'vst', 3.6, -4.6, 2.6, 1.6, 3], ['forge', 'machine', 7.2, -3.8, 4.6, 3.4, 3.2, { k: 'pump' }], ['forge', 'line', 0, .8, 11.4, 1.8, .95, { k: 'torso' }], ['forge', 'cart', -7.4, 2.4, 1.6, .9, 1.35, { k: 'head' }], ['forge', 'cart', 7.4, 1.4, 1.6, .9, 1.35, { k: 'arm' }], ['forge', 'filt', -4, 5, 4.4, 1.5, 2.4], ['forge', 'jig', 5, 4.6, 2.6, 1.6, 2.3]], g: [[0, 3.4, 2.4, 0xc8f0ff, 90]] },
  { m: 'sand', c: 0xffffff, w: 20, d: 14, s: [[.4, 0xc8a878], [.5, 0xa88858], [.4, 0x8a6a48]], l: [['coast', 'palm', -7, -4, .5, .5, 6], ['coast', 'palm', -3.6, -5.4, .5, .5, 6], ['coast', 'palm', 6.4, -4.6, .5, .5, 6], ['coast', 'palm', 8.6, -1.4, .5, .5, 6], ['coast', 'rock', 2.4, -4.2, 6, 4, 2.6], ['coast', 'guard', -8, 1, 1.5, 1.5, 2.6], ['coast', 'dinghy', -2.6, 1, 4.4, 1.9, 1], ['coast', 'lounger', 3.6, 1.6, 2.2, 2, .9, { a: H2, c: 0x1f9dc0 }], ['coast', 'lounger', 6.6, 2.4, 2.2, 2, .9, { a: H2 }], ['coast', 'boards', -5.2, -2.4, 3.4, .5, 2], ['coast', 'kayak', 1.4, 5.2, 3.8, 1.5, .8], ['coast', 'castle', -5.6, 4.6, 1.6, 1.6, .35]], g: [[0, 4, 2, 0xfff0d0, 60]] },
  { m: 'dfloor', c: 0xffffff, w: 20, d: 14, l: [['deep', 'core', 0, -3, 2.4, 2.4, 3.4, { no: 3 }], ['deep', 'column', -8, -4.6, 1.6, 1.6, 8], ['deep', 'column', 8, -4.6, 1.6, 1.6, 8], ['deep', 'server', -4.6, -4.8, 5, 1.5, 2.8], ['deep', 'server', 4.6, -4.8, 5, 1.5, 2.8], ['deep', 'chiller', -4.8, .6, 7, 1.7, 2.7], ['deep', 'pumpset', 5.2, .4, 7, 1.6, 2.3], ['deep', 'reel', -7.6, 4.8, 1.4, 1, 1.4], ['deep', 'pallet', 1.4, 5, 2.4, 1.3, 1.1], ['deep', 'airbank', 6.4, 4.8, 6, 1.1, 2.4]], g: [[0, 4.4, -.6, 0x3ac0e8, 130], [6, 3.4, 3, 0xffc890, 50]] },
  { m: 'asphalt', c: 0x8a8f98, w: 21, d: 14, b: K => { house(K, 6.0, -5, 7.6, 11, 9, 'plaster', 0xd8d0c4); }, l: [['lock', 'carrier', -5.4, -2.6, 7.4, 2.85, 3.1], ['lock', 'apc', 4.6, 1.2, 6.5, 3, 2.6], ['lock', 'gatepost', -9.4, -5.4, 1.2, 1.2, 4.05], ['lock', 'gatepost', .2, -5.4, 1.2, 1.2, 4.05], ['lock', 'shrine', -6.4, 4.6, 5.2, 1.3, 1.75], ['lock', 'camp', 5, 5.6, 6.2, 1.1, .5], ['lock', 'sandbag', -.8, 3, 3.2, .8, .95], ['lock', 'table', 9.2, 4, 1.8, .8, .76, { k: 1 }]], g: [[-3, 4, 3, 0xffb070, 80], [4, 4, 4, 0xff5a40, 70]] },
  { m: 'sdeck', c: 0x8a929a, w: 21, d: 12, b: K => carcut(K), l: [['rail', 'seats', -6.6, -2.4, 6, 1.6, 1.3], ['rail', 'seats', -6.6, 2.6, 6, 1.6, 1.3, { a: PI }], ['rail', 'bar', 0, -2.4, 6, 1.6, 1.3], ['rail', 'vend', 6.6, -2.9, 4.2, .82, 2.05], ['rail', 'booth', .2, 2.6, 6, 1.6, 1.3, { a: PI }], ['rail', 'lug', 7, 3, 4.4, .88, 2.05, { a: PI }]], g: [[-5, 2.8, 0, 0xffe0b0, 60], [4, 2.8, 0, 0xffe0b0, 60]] },
];
/** 車廂剖面：弧頂骨架、行李架、窗框，前側打開 */
function carcut(K) {
  K.at(0, 0, 0); K.box('concrete', 0, -.5, 0, 21, .5, 8, { col: 0x3a4048, b: 0 }); const W = 21, z = -3.7; K.box('paint', 0, .55, z, W, 1.1, .16, { col: 0xd8dce0, b: .02 }); K.box('paint', 0, 2.75, z, W, .7, .16, { col: 0xd8dce0, b: .02 }); K.box('paint', 0, .22, z - .09, W, .16, .02, { col: 0xc03a28, b: 0 }); for (let i = 0; i <= 7; i++) K.box('paint', -W / 2 + i * W / 7, 1.75, z, .5, 1.4, .16, { col: 0xc8ccd0, b: .02 }); for (let i = 0; i < 7; i++) { const X = -W / 2 + (i + .5) * W / 7; K.box('glass', X, 1.75, z, W / 7 - .5, 1.34, .03, { col: 0x5a6a80, b: 0 }); for (const s of [-1, 1]) K.box('steel', X, 1.75 + s * .69, z + .09, W / 7 - .46, .04, .05, { b: 0 }); }
  const P = i => { const a = -.18 + i / 9 * (PI * .5 + .5); return [3.12 + sin(a) * .55 * (a > H2 ? 1 : 1), -3.7 * cos(a * .98)]; }; for (let i = 0; i < 9; i++) { const [y0, z0] = P(i), [y1, z1] = P(i + 1), L = Math.hypot(y1 - y0, z1 - z0); if (i < 6) K.box('paint', 0, (y0 + y1) / 2 + .04, (z0 + z1) / 2, W, .08, L + .02, { rx: -Math.atan2(y1 - y0, z1 - z0), col: 0xe4e6e8, b: 0 }); for (let j = 0; j <= 7; j++) K.bar('steel', [-W / 2 + j * W / 7, y0, z0], [-W / 2 + j * W / 7, y1, z1], .10, { col: 0x8a929a }); }
  for (const s of [-1, 1]) K.box('neon', 0, 3.52, s * .5 - .8, W - 1, .03, .12, { col: 0xfff0d8, k: 1.8, b: 0 }); K.box('steel', 0, 2.30, z + .42, W - .6, .03, .5, { col: 0x9aa4ac, b: 0 }); for (let i = 0; i < 12; i++) K.box('cloth', -9 + i * 1.6, 2.46, z + .40, .5 + (i % 3) * .16, .28, .36, { col: [0x7a3a30, 0x2c4a5a, 0x6a6048, 0x3a3a44][i % 4], b: .05 }); K.cyl('steel', 0, 2.18, -1.1, .02, W - 1, { axis: 'x', seg: 8 }); for (let i = 0; i < 16; i++) { K.box('cloth', -9 + i * 1.2, 2.02, -1.1, .03, .30, .02, { col: 0x3a4046, b: 0 }); K.ring('plain', -9 + i * 1.2, 1.80, -1.1, .08, .014, { rx: 0, col: 0xe8e4d8 }); }
}
/** 蓋一座切片；at：[x, y, z, 轉角, 傾斜] */
export function diorama(lv, i, at) {
  const S = SETS[i], K = new Kit(lv.K.M, lv.K.hi, []), g = new THREE.Group(), px = Object.create(lv); K.cast = false; g.position.set(at[0], at[1], at[2]); g.rotation.set(at[4] || 0, at[3], at[5] || 0, 'YXZ'); g.updateMatrixWorld(true); Object.assign(px, { g, K, src2: [], glow: [], mobile: lv.mobile, parts: [], fronds: [], tufts: [], blooms: [], fans: [], spin: [], vapor: [], later: [], belts: [], beams: [], drip: [], grass: [] });
  slab(K, S.m, S.w, S.d, S.c, { l: S.s, q: i }); S.b?.(K, px); for (const [th, p, x, z, w, d, h, o] of S.l) mem(K, bx(th, p, x, z, w, d, h, o), px); for (const q of S.g || []) lampGlow(px, ...q);
  K.at(0, 0, 0); K.box('plain', 0, -.36, S.d / 2 + .02, 7.4, 1.15, .05, { col: 0xcdd6e0, b: .02 }); K.quad('ndec', 0, -.36, S.d / 2 + .052, 7.0, 1.094, NK['m' + i], {}); K.build(g); lv.g.add(g); const G = g.matrixWorld; for (const e of px.parts) (lv.parts ||= []).push({ ...e, fn: (i, t, M) => { if (e.fn(i, t, M) === false) return false; M.premultiply(G); } });
  for (const n of ['fronds', 'tufts', 'blooms', 'grass']) for (const a of px[n]) { const p = new THREE.Vector3(a[0], a[1], a[2]).applyMatrix4(G); (lv[n] ||= []).push([p.x, p.y, p.z, ...a.slice(3)]); }
  const v = new THREE.Vector3(), W = a => v.set(a[0], a[1], a[2]).applyMatrix4(g.matrixWorld); for (const a of px.src2) { W(a); (lv.src2 ||= []).push([v.x, v.y, v.z, a[3], a[4]]); } for (const a of px.glow) { W(a); (lv.glow ||= []).push([v.x, v.y, v.z, ...a.slice(3)]); } return g;
}
