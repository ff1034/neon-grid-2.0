// 第 12 章「主格」：格網內部。頭頂是倒懸的霓都，腳下是資料地板，前 11 章的記憶被擺在白光裡重組
import * as THREE from 'three';
import { Kit, DECAL as D } from './kit.js';
import { both } from './grid.js';
import { mid } from './coastprops.js';
import { lathe, puff, quiet } from './coastmore.js';
import { at } from './coastplus.js';
import { glows } from './lockfx.js';
import { nulla } from './deepfx.js';
import { greenery } from './coastfx.js';
import { PEARL, NK, MEM, rng, city, ground, motes, towers, threads, veil } from './nullafx.js';
import { mem, patch, tag, diorama } from './nullamem.js';
const { PI, abs, cos, sin, max, min, round, floor, sqrt, hypot } = Math, H2 = PI / 2;
const WH = 0xdfe6ee, DK = 0x20262e, GR = 0x5a6572, IC = 0x7fd0f4, LB = 0xe0c8a0;
export const NULLA_LOOK = { noCity: true, closed: true, fog: PEARL, dens: .0062, sky: [0x3c4660, 0x8a96ac, 0xb9c3d2], hemi: [0xdfe8f6, 0x8c98aa, 1.15], sun: [0xfff2e2, 2.3], sunDir: [22, 46, 16], exposure: .86 };
export const NULLA_AIR = [{ to: 30, hemi: [0xdfe8f6, 0x8c98aa, 1.15], sun: 2.3, fog: PEARL, dens: .0062, env: .9 }, { to: 999, hemi: [0xd0deF4, 0x7886a0, 1.05], sun: 1.9, fog: 0xadb9cc, dens: .0066, env: .95 }];

const scr = (K, n, x, y, z, w, ry = 0) => at(K, x, y, z, ry, () => { K.box('plain', 0, 0, -.03, w + .06, w / 2 + .06, .06, { col: 0x10151a, b: .012 }); K.quad('nlitn', 0, 0, .003, w, w / 2, NK[n], { k: .95 }); });
/** 用光的方塊堆出一個人：姿勢 p 決定手臂與頭；越往上越散開 */
function body(K, x, z, p, ry) {
  const seg = (q, a, b, r0, r1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], t = min(1, max(0, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1] + (q[2] - a[2]) * d[2]) / l)); return hypot(q[0] - a[0] - d[0] * t, q[1] - a[1] - d[1] * t, q[2] - a[2] - d[2] * t) - r0 - (r1 - r0) * t; };
  const A = [[[.24, .86, 0], [-.24, .86, 0]], [[.30, .82, .06], [-.10, 1.02, .24]], [[.12, 1.00, .26], [-.12, 1.00, .26]], [[.25, .84, 0], [-.42, 1.62, .05]], [[.10, 1.24, .22], [-.24, .86, 0]], [[.24, .86, 0], [-.34, 1.14, .34]]][p], hd = [[0, 1.60, .02], [.03, 1.60, .02], [0, 1.56, .07], [0, 1.60, 0], [.02, 1.58, .05], [0, 1.61, .02]][p];
  const L = [[[.09, .10, .01], [.10, .50, .02], .055, .07], [[.10, .50, .02], [.09, .92, 0], .07, .095], [[-.09, .10, .01], [-.10, .50, .02], .055, .07], [[-.10, .50, .02], [-.09, .92, 0], .07, .095], [[.07, .94, 0], [.10, 1.34, 0], .12, .10], [[-.07, .94, 0], [-.10, 1.34, 0], .12, .10], [[0, 1.36, 0], [0, 1.50, .01], .06, .05], [[.09, .06, .10], [.09, .08, 0], .045, .05], [[-.09, .06, .10], [-.09, .08, 0], .045, .05]];
  A.forEach((h, i) => { const s = i ? -1 : 1, S = [s * .20, 1.36, 0], E = [(S[0] + h[0]) / 2 + s * .08, (S[1] + h[1]) / 2 - .05, (S[2] + h[2]) / 2 - .06]; L.push([S, E, .055, .046], [E, h, .046, .036]); });
  const s = K.hi ? .044 : .075, R = rng(p * 9 + 4), C = new THREE.Color(); K.at(x, .46, z, ry); for (let y = .04; y < 1.78; y += s) for (let a = -.5; a < .5; a += s) for (let b = -.24; b < .42; b += s) { const q = [a, y, b]; let d = hypot((a - hd[0]) * 1.12, (y - hd[1]) * .88, b - hd[2]) - .108; for (const l of L) d = min(d, seg(q, ...l)); if (d > .004 || d < -s * 1.3) continue; const e = max(0, y - 1.15) * .42; if (R() < .05 + e * .8) continue; const j = R() < .10 + e ? R() * .10 : 0, k = .75 + R() * .7; K.box('neon', a + (R() - .5) * j, y + j * 1.6, b + (R() - .5) * j, s * .82, s * .82, s * .82, { col: p === 5 ? 0xffc890 : 0x9fdcff, k, b: 0 }); }
}
const P = {
  mem(K, b, lv) {
    mem(K, b, lv); if (b.th === 'rail' && b.p === 'seats') { const [x, z, w, d] = mid(b), W = min(w, d), L = max(w, d), zw = -W / 2 - .20; K.at(x, 0, z, b.a || 0); for (let i = 0; i <= 4; i++) { const X = -L / 2 + .06 + i * (L - .12) / 4; K.box('paint', X, 1.17, zw - .02, .09, 2.34, .07, { col: 0xc8d0d4, b: .012 }); K.box('steel', X, .012, zw - .02, .24, .024, .20, { b: .004 }); for (const s of [-1, 1]) K.cyl('steel', X + s * .08, .03, zw - .02, .014, .016, { seg: 6 }); } for (const y of [.62, 1.0]) K.box('paint', 0, y, zw - .02, L - .12, .05, .04, { col: 0xc8d0d4, b: .008 }); K.box('paint', 0, .82, zw - .02, L - .2, .30, .02, { col: 0x24405a, b: 0 }); K.box('paint', 0, .82, zw - .032, L - .2, .05, .006, { col: 0xc03a28, b: 0 }); }
  },
  /** 樣本艙：圓形底座、玻璃筒、頂蓋與管線，裡面是由光重組的人形 */
  sample(K, b, lv) {
    const [x, z] = mid(b), n = b.n - 1, ry = b.a || 0, sg = K.hi ? 32 : 16; K.at(x, 0, z, ry); K.box('paint', 0, .09, 0, 1.62, .18, 1.62, { col: GR, b: .03 }); lathe(K, 'paint', [[0, .18], [.78, .18], [.78, .30], [.70, .36], [.70, .44], [0, .44]], 0, 0, 0, { seg: sg, col: WH }); K.ring('neon', 0, .40, 0, .705, .016, { col: IC, k: 2 }); K.ring('neon', 0, .45, 0, .46, .008, { col: 0x9fdcff, k: 1.2 }); K.cyl('plain', 0, .444, 0, .62, .006, { seg: sg, col: 0x141d28 });
    for (let i = 0; i < 11; i++) { const a = PI + (i + .5) / 11 * PI, c = cos(a), s = sin(a); K.box('plain', c * .60, 1.42, s * .60, .165, 1.92, .03, { ry: H2 - a, col: i % 2 ? 0x101a26 : 0x16222f, b: .006 }); if (i % 2) K.box('neon', c * .582, 1.42, s * .582, .008, 1.7, .006, { ry: H2 - a, col: 0x3a86b0, k: .8, b: 0 }); else for (const y of [.8, 1.42, 2.04]) K.box('steel', c * .580, y, s * .580, .09, .05, .008, { ry: H2 - a, col: 0x4a5866, b: 0 }); }
    K.geo('pane', new THREE.CylinderGeometry(.68, .68, 1.96, sg, 1, true), 0, 1.42, 0, { col: 0xe4f2fa }); for (const y of [.50, 2.36]) K.ring('steel', 0, y, 0, .69, .028, { col: 0xb8c2cc }); for (let i = 0; i < 4; i++) { const a = i * H2 + PI / 4; K.box('paint', cos(a) * .72, 1.42, sin(a) * .72, .07, 1.98, .07, { ry: -a, col: WH, b: .012 }); K.box('neon', cos(a) * .758, 1.42, sin(a) * .758, .006, 1.7, .014, { ry: -a, col: IC, k: 1.2, b: 0 }); for (const y of [.62, 2.22]) K.cyl('steel', cos(a) * .76, y, sin(a) * .76, .018, .02, { rz: H2, ry: -a, seg: 6 }); }
    lathe(K, 'paint', [[0, 2.40], [.72, 2.40], [.78, 2.46], [.78, 2.62], [.62, 2.74], [.30, 2.80], [0, 2.80]], 0, 0, 0, { seg: sg, col: WH }); K.ring('plain', 0, 2.54, 0, .785, .014, { col: DK }); K.ring('neon', 0, 2.392, 0, .50, .012, { col: 0xdff2ff, k: 1.4 }); for (let i = 0; i < 5; i++) { const a = -.8 + i * .4; K.tube('plain', [[sin(a) * .34, 2.72, -.26], [sin(a) * .42, 3.2, -.62 - (i % 2) * .1], [sin(a) * .7, 2.3, -.92], [sin(a) * .8, .5, -.86], [sin(a) * .8, .06, -.80]], .024 + (i % 2) * .012, { col: [DK, 0x8a3a2c, DK, 0x2c5a78, DK][i] }); }
    K.box('paint', 0, .30, .86, .62, .14, .16, { rx: .3, col: DK, b: .02 }); K.bar('steel', [-.98, .10, .62], [-.98, 1.02, .62], .05); at(K, -.98, 1.22, .62, .25, () => { K.box('plain', 0, 0, -.02, .82, .44, .05, { col: 0x10151a, b: .012 }); K.quad('nlitn', 0, 0, .008, .78, .39, NK['s' + n], { k: 1 }); }); K.box('paint', -.98, .03, .62, .34, .06, .34, { col: GR, b: .01 }); body(K, x, z, n, ry); (lv.src2 ||= []).push([x + sin(ry) * 1.3, 1.8, z + cos(ry) * 1.3, n === 5 ? 0xffc890 : 0xa8dcff, 9]);
  },
  /** 中央高台：三層石階、銅邊、兩側的螢幕 */
  dais(K, b, lv) {
    const [x, z] = mid(b), L = b.x1 - b.x0, W = b.z1 - b.z0, H = b.y1; K.at(x, 0, z); K.box('tdark', 0, .10, 0, L + .10, .20, W + .10, { b: .02 }); K.box('tstone', 0, .60, 0, L, .84, W, { b: .015 }); K.box('tdark', 0, H - .10, 0, L + .06, .20, W + .06, { b: .02 }); K.box('tbrz', 0, 1.0, 0, L + .03, .03, W + .03, { col: LB, b: 0 }); K.box('neon', 0, .215, 0, L + .02, .02, W + .02, { col: IC, k: 1.6, b: 0 });
    both(s => at(K, 0, 0, 0, s > 0 ? 0 : PI, () => { for (let i = 0; i <= 5; i++) K.box('tbrz', -L / 2 + .06 + i * (L - .12) / 5, .60, W / 2 + .012, .05, .76, .024, { col: LB, b: .006 }); ['habit', 'why', 'sum'].forEach((n, i) => scr(K, s > 0 ? n : ['wave', 'why', 'city'][i], -L / 5 * 2 + i * L / 5 * 2, .61, W / 2 + .034, 1.34)); for (const i of [-1, 1]) for (let j = 0; j < 7; j++) K.box('plain', i * L / 5, .36 + j * .08, W / 2 + .008, 1.1, .024, .016, { col: DK, b: 0 }); }));
    quiet(K, () => { K.box('tbrz', 0, H + .003, 0, L - .5, .006, W - .5, { col: LB, b: 0 }); K.box('tstone', 0, H + .006, 0, L - .62, .006, W - .62, { b: 0 }); for (const [R, r] of [[2.9, .03], [2.3, .015], [1.2, .02]]) K.ring('neon', 0, H + .010, 0, R, r * .5, { col: IC, k: 1.3 }); for (let i = 0; i < 12; i++) { const a = i * PI / 6; K.box('tbrz', cos(a) * 2.6, H + .012, sin(a) * 2.6, .46, .004, .05, { ry: -a, col: LB, b: 0 }); } }); (lv.src2 ||= []).push([x, 3.6, z, 0xbfe4ff, 60]);
  },
  /** 椅子後面的接線箱：細線進、粗纜出 */
  junction(K, b) {
    const [x, z] = mid(b), H = b.y1, W = b.z1 - b.z0, D0 = b.x1 - b.x0; K.at(x, 0, z, -H2); K.box('paint', 0, .06, 0, W + .06, .12, D0 + .06, { col: GR, b: .015 }); K.box('paint', 0, H / 2 + .04, 0, W, H - .10, D0, { col: WH, b: .03 }); K.box('plain', 0, H * .50, D0 / 2 + .006, W - .24, H - .34, .03, { col: DK, b: .01 });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) { K.cyl('steel', (i - 4.5) * .26, .30 + j * .17, D0 / 2 + .034, .045, .03, { axis: 'z', seg: 12, col: 0xc8d0d8 }); if ((i * 3 + j) % 4 === 0) K.box('neon', (i - 4.5) * .26 + .07, .30 + j * .17 + .05, D0 / 2 + .026, .016, .016, .008, { col: (i + j) % 3 ? 0x7ff0c0 : 0xffb060, k: 1.6, b: 0 }); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) K.cyl('steel', (i - 5.5) * .235, .34 + j * .26, -D0 / 2 - .02, .10, .05, { axis: 'z', seg: 14, col: 0x9aa4ae }); both(s => { K.box('paint', s * (W / 2 + .012), H * .5, 0, .02, H * .6, D0 * .7, { col: 0xc4cdd8, b: .006 }); for (let i = 0; i < 6; i++) K.box('plain', s * (W / 2 + .024), H * .36 + i * .06, 0, .006, .02, D0 * .5, { col: DK, b: 0 }); }); at(K, 0, H, .10, 0, () => { K.box('plain', 0, .10, 0, .9, .26, .06, { rx: -.5, col: 0x10151a, b: .012 }); }); K.box('neon', 0, H - .02, D0 / 2 + .004, W - .1, .014, .01, { col: IC, k: 1.5, b: 0 });
  },
  chair(K, b, lv) { mem(K, { ...b, y0: .1001, th: 'tower', p: 'chair', k: 'seven' }, lv); },
};
export const NULLA_PROPS = P;

/** 場內的記憶地面：[章, 材質, x, z, 寬, 深, 顏色, 標籤 x, z, 寬, 轉角] */
const FLOORS = [
  [0, 'asphalt', -44, 0, 18, 23, 0x9aa0a8, -55.6, 5.4, 6.4], [1, 'floor', -28, -15, 10, 9, 0x9aa4ac, -28.2, -9.2, 6.4, 1], [2, 'stage', -27, 14.5, 12, 9, 0xa098b8, -28.2, 9.2, 6.4, 1], [2, 'stage', -20, 0, 5, 12, 0xa098b8], [3, 'sdeck', -4, 0, 7, 15, 0xb4bec8, -11.6, 0, 6.4],
  [4, 'plate', -10, -13, 8, 6, 0xe8c8b4], [4, 'plate', 14, -14, 13, 9, 0xe8c8b4, 14, -8.2, 6.4, 1], [5, 'epoxy', -10, 13.4, 9, 6, 0x7a868c, -10, 9.4, 6.4, 1], [6, 'sand', 12, 15.6, 14, 13, 0xffffff, 12, 8.0, 6.4, 1], [7, 'dfloor', 25.5, 0, 13, 27, 0xffffff, 17.0, 4.8, 5.2], [8, 'asphalt', 37.4, -15.5, 9, 18, 0x9aa0a8, 37.4, -5.4, 6.4, 1], [9, 'sdeck', 37.4, 15.5, 9, 18, 0x9aa2aa, 37.4, 5.4, 6.4, 1], [10, 'tstone', 54.5, 0, 14, 20, 0xffffff, 46.2, 7.2, 5.2], [9, 'sdeck', 44.2, 0, 5, 9, 0x9aa2aa],
];
/** 外圈散落的小碎片：[章, 材質, x, z, 寬, 深, 顏色] */
const BITS = [[4, 'plate', 6, -20, 7, 4, 0xe8c8b4], [0, 'asphalt', -45, -30, 6, 4, 0x9aa0a8], [1, 'floor', -45, 29.6, 6, 5, 0x9aa4ac], [2, 'stage', -16, -30.4, 6, 4, 0xa098b8], [3, 'sdeck', -14, 30.4, 6, 4, 0xb4bec8], [4, 'plate', 20, -30, 6, 4.5, 0xe8c8b4], [6, 'sand', 21, 30.2, 7, 5, 0xffffff], [8, 'asphalt', 33, -30.4, 8, 4, 0x9aa0a8], [7, 'dfloor', 33.6, 30, 6, 4.5, 0xffffff], [10, 'tstone', 55.5, -19.6, 7, 5, 0xffffff], [10, 'tstone', 55.5, 19.6, 7, 5, 0xffffff], [9, 'sdeck', 56, 29.4, 7, 4, 0x9aa2aa], [5, 'epoxy', 56, -29.4, 7, 4, 0x7a868c]];
/** 場外切片的位置：[章, x, y, z, 轉角, 傾斜 x, 傾斜 z] */
const DIO = [[0, -48, 1.1, -47, 0, .03, .02], [2, -23, 2.4, -50, 0, .05, -.03], [4, 3, 1.4, -48, 0, .03, .03], [6, 28, 2.2, -49, 0, .05, -.02], [8, 53, 1.3, -47.5, -.12, .03, .02], [1, -48, 1.5, 48, PI, .03, -.02], [3, -22, 2.6, 50, PI, .05, .03], [5, 4, 1.3, 48, PI, .03, -.03], [7, 29, 2.3, 49.5, PI, .05, .02], [9, 53, 1.4, 47, PI + .12, .03, -.02]];

export function dressNulla(K, lv) {
  const q = lv.mobile; lv.partFar = 90; for (const [, m, x, z, w, d, c] of BITS) patch(K, m, x, z, w, d, c); for (const [i, m, x, z, w, d, c, tx, tz, tw, h] of FLOORS) { patch(K, m, x, z, w, d, c); if (tx !== undefined) tag(K, i, tx, tz, tw, h ? 0 : -H2); }
  K.at(-60.2, .018, 0, -H2); quiet(K, () => K.quad('ndec', 0, 0, 0, 8.4, 8.4 * 160 / 1024, NK.hello, { rx: -H2 }));
  // 雨巷路面的標線與人孔蓋、大廳的長地毯
  quiet(K, () => { K.at(-45, .019, 0); for (let i = 0; i < 4; i++) K.quad('decal', -5.4 + i * 3.6, 0, 0, 2.4, .16, D.line, { rx: -H2 }); K.quad('decal', 2.6, .002, 3.4, 1.0, 1.0, D.manhole, { rx: -H2 }); both(s => K.quad('decal', 0, 0, s * 10.6, 14, .14, D.yline, { rx: -H2 })); K.at(52.4, .013, 0); K.box('tcarp', 0, .004, 0, 11.6, .010, 3.0, { col: 0x7a2024, b: 0 }); both(s => K.box('tbrz', 0, .006, s * 1.54, 11.7, .012, .06, { col: LB, b: 0 })); });
  // 牽著的手：海邊的小腳印和大腳印，走到一半就停了
  patch(K, 'sand', -58.6, -28, 8, 6, 0xffffff); quiet(K, () => { K.at(-58.6, .013, -28); for (let i = 0; i < 9; i++) { const X = -3.2 + i * .62, e = i % 2 ? 1 : -1; for (const [z0, k, u] of [[.30, 1, 1], [-.34, .58, .98]]) { const Z = z0 + e * .11 * k, c = { col: 0xb09a7c, seg: 14 }, d = (x, z, r, s = 1) => K.geo('sand', new THREE.CircleGeometry(r * k, 14).rotateX(-H2).scale(s, 1, 1), X * u + x * k, .004, Z + z * k, c); d(-.085, 0, .038, 1.2); d(-.02, e * .012, .026, 1.7); d(.055, 0, .050, 1.1); for (let j = 0; j < 5; j++) d(.128 - j * j * .0032, -e * (.042 - j * .021), .016 - j * .0017); } } }); mem(K, { th: 'coast', p: 'castle', x0: -56.6, x1: -55, z0: -30.6, z1: -29, y0: 0, y1: .35, a: 0 }, lv);
  core(K, lv); for (const [i, ...a] of DIO) if (!q || i % 2 === 0 || i === 1 || i === 7) diorama(lv, i, a);
}
/** 巨環的底座：兩層基座、照著環的弧度切出來的托架、夾座與供電軟管。托架只碰到環的外緣 */
function cradle(K, X, Y) {
  const B = 1.4, RO = 18.95, arc = z => Y - B - sqrt(RO * RO - z * z), N = K.hi ? 48 : 20;
  K.at(X + .8, 0, 0); K.box('concrete', 0, .25, 0, 8.4, .5, 38, { col: 0x8a96a6, b: .04 }); K.box('paint', 0, .95, 0, 7.6, .9, 35, { col: WH, b: .04 }); K.box('plain', 0, .54, 0, 7.64, .08, 35.04, { col: DK, b: 0 }); K.box('neon', 0, 1.33, 0, 7.63, .025, 35.03, { col: IC, k: 1.5, b: 0 }); K.box('sdeck', 0, B + .01, 0, 7.3, .02, 34.6, { col: 0x9aa4b0, b: 0 });
  // 基座正面：面板接縫、散熱格柵、狀態螢幕
  at(K, -3.8, 0, 0, -H2, () => { for (let i = 0; i <= 14; i++) K.box('plain', -17.4 + i * 34.8 / 14, .94, .004, .02, .74, .012, { col: DK, b: 0 }); K.box('plain', 0, 1.06, .006, 18.8, .52, .02, { col: 0x2a323c, b: .006 }); both(s => { [['wave', 11.2], ['city', 15.9]].forEach(([n, x]) => scr(K, s > 0 ? n : { wave: 'habit', city: 'sum' }[n], s * x, .95, .05, 1.36)); K.box('plain', s * 13.6, .95, .006, 1.9, .56, .02, { col: DK, b: .006 }); for (let j = 0; j < 7; j++) K.box('steel', s * 13.6, .73 + j * .072, .022, 1.8, .026, .03, { rx: .5, col: 0x9aa4ae, b: 0 }); }); });
  // 托架：前後兩片弧形鋼板，中間用肋板連起來
  const sh = new THREE.Shape(); sh.moveTo(-15.6, 0); sh.lineTo(15.6, 0); sh.lineTo(15.6, .5); sh.lineTo(12.9, arc(12.6)); for (let i = 0; i <= N; i++) { const z = 12.6 - i / N * 25.2; sh.lineTo(z, arc(z)); } sh.lineTo(-12.9, arc(12.6)); sh.lineTo(-15.6, .5); sh.closePath();
  both(s => { for (const [z, y, r] of [[10.7, 1.9, 1.15], [7.3, 1.25, .68], [4.4, .85, .42], [13.1, 1.5, .62]]) { const h = new THREE.Path(); h.absarc(s * z, y, r, 0, PI * 2, true); sh.holes.push(h); } });
  both(s => { const g = new THREE.ExtrudeGeometry(sh, { depth: .34, bevelEnabled: false, curveSegments: K.hi ? 20 : 8 }).rotateY(H2); K.at(X + s * 1.15 - .17, B + .02, 0); K.geo('paint', g, 0, 0, 0, { col: 0xc8d0da }); });
  K.at(X, B + .02, 0); for (const z of [0, 2.6, 5.9, 8.9, 12.2]) for (const s of z ? [-1, 1] : [1]) { const h = arc(max(0, z - .2)) - .06; K.box('paint', 0, h / 2, s * z, 1.96, h, .24, { col: GR, b: .01 }); }
  // 鋼板正面：孔的補強環與螺栓、焊接肋、拼接縫、編號
  const F = -1.335; both(s => { for (const [z, y, q] of [[10.7, 1.9, 1.15], [7.3, 1.25, .68], [4.4, .85, .42], [13.1, 1.5, .62]]) { K.ring('steel', F, y, s * z, q + .07, .055, { rx: 0, ry: H2, col: 0x9aa4b0 }); const m = K.hi ? 14 : 6; for (let i = 0; i < m; i++) K.cyl('steel', F, y + cos(i / m * 6.283) * (q + .20), s * z + sin(i / m * 6.283) * (q + .20), .032, .04, { axis: 'x', seg: 6, col: 0xd4dae0 }); }
    for (const [z, h] of [[2.6, .95], [5.85, 1.55], [8.95, 2.7], [12.2, 5.0]]) { K.box('paint', F, h / 2, s * z, .10, h, .14, { col: 0xa8b4c2, b: .01 }); K.box('paint', F, .05, s * z, .16, .10, .44, { col: 0xa8b4c2, b: .01 }); } K.box('plain', F + .012, 3.55, s * 11.0, .006, .02, 2.2, { col: DK, b: 0 }); K.box('paint', F, .06, s * 7.6, .08, .12, 14.8, { col: GR, b: .01 }); for (let i = 0; i < 20; i++) K.cyl('steel', F - .05, .06, s * (.6 + i * .74), .03, .03, { axis: 'x', seg: 6, col: 0xd4dae0 }); });
  // 弧面上的緩衝墊、螺栓與光條
  for (let i = 0; i < 26; i++) { const a = (i - 12.5) * .0555, q = RO + .10, y = Y - B - .02 - cos(a) * q, z = sin(a) * q; K.box('plain', 0, y, z, 2.9, .14, .96, { rx: -a, col: DK, b: .01 }); both(s => { K.cyl('steel', s * 1.345, Y - B - .02 - cos(a) * (RO + .42), sin(a) * (RO + .42), .075, .06, { axis: 'x', seg: 6, col: 0xb8c2cc }); K.box('neon', s * 1.33, Y - B - .02 - cos(a) * (RO + .70), sin(a) * (RO + .70), .016, .035, .92, { rx: -a, col: IC, k: 1.5, b: 0 }); }); }
  both(s => { // 托架兩端的液壓夾座、斜撐、腳座
    const a = s * .745, q = RO + .55, y = Y - B - .02 - cos(a) * q, z = sin(a) * q; K.box('paint', 0, y, z, 3.3, 1.0, 1.7, { rx: -a, col: 0xe0a83a, b: .05 }); K.box('plain', 0, y, z, 3.34, .22, 1.74, { rx: -a, col: DK, b: 0 }); for (const x of [-1.1, 1.1]) { const e = cos(a) * .5, f = sin(a) * .5; K.bar('steel', [x, y - e, z + f], [x * 1.9, .1, s * 16.4], .30, { col: 0xc8d0d8 }); K.bar('paint', [x * 1.45, y * .5 + .1, (z + s * 16.4) / 2 + s * .1], [x * 1.9, .1, s * 16.4], .50, { col: GR }); K.box('paint', x * 1.9, .12, s * 16.4, .9, .24, .9, { col: GR, b: .03 }); both(u => both(v => K.cyl('steel', x * 1.9 + u * .34, .26, s * 16.4 + v * .34, .06, .05, { seg: 6, col: 0xc8d0d8 }))); }
    for (let i = 0; i < 5; i++) { const z1 = s * (1.0 + i * .30), z2 = s * (.9 + i * .34); K.tube('plain', [[-2.5, 0, z1], [-2.5, .5, z1], [-2.2, .92, z2], [-1.75, 1.16 + i * .03, z2]], .07, { n: 14, col: [0x6a2a22, 0x20485e, 0x2a323a][i % 3] }); K.cyl('steel', -2.5, .06, z1, .11, .12, { seg: 12, col: 0xc8d0d8 }); K.box('steel', -1.66, 1.20 + i * .03, z2, .22, .20, .22, { col: 0x9aa4ae, b: .02 }); }
    for (const x of [-2.3, 3.4]) { K.box('coat', x, .55, s * 14.2, .9, 1.1, 1.2, { col: 0x3a4652, b: .03 }); K.box('plain', x - .46, .62, s * 14.2, .02, .7, .9, { col: DK, b: 0 }); for (let i = 0; i < 4; i++) K.box('neon', x - .475, .40 + i * .14, s * 14.2 - .3, .01, .03, .12, { col: i === 2 ? 0xffb060 : 0x7ff0c0, k: 1.5, b: 0 }); }
  });
}
/** 椅子到接線箱：椅面下方的接線面板，每條線都插在插座上，落地後平貼地毯，再逐一插進接線箱 */
function chairWires(K, R) {
  const COL = [0x1c2228, 0x2a323a, 0x8a3426, 0x2a6484, 0xc8a050, 0x3a3f46], G = .022, uz = u => (u - 4.5) * .066, vy = v => .217 + v * .069;
  K.at(54, 0, 0, H2); K.box('tbrz', 0, .322, .488, .668, .300, .030, { col: 0x9a7a48, b: .006 }); K.box('plain', 0, .322, .500, .640, .272, .016, { col: 0x14181c, b: .003 }); both(s => both(t => K.cyl('steel', s * .322, .322 + t * .138, .505, .007, .006, { axis: 'z', seg: 6, col: 0xe0d0a0 })));
  for (let u = 0; u < 10; u++) for (let v = 0; v < 4; v++) { K.cyl('steel', uz(u), vy(v), .511, .0235, .012, { axis: 'z', seg: 12, col: 0xb8a068 }); K.cyl('plain', uz(u), vy(v), .530, .0195, .034, { axis: 'z', seg: 10, col: 0xc8d0d8 }); }
  K.at(0, 0, 0);
  for (let u = 0; u < 10; u++) for (let v = 0; v < 4; v++) { if (!K.hi && (u + v) % 2) continue;
    // 每條線在地上有自己的位置，不重疊也不交叉
    const slot = u * 4 + v, r = .012 + R() * .008, f = G + r, z0 = -uz(9 - u), y0 = vy(v), z1 = (slot - 19.5) * .058, z2 = (u - 4.5) * .26, y2 = .30 + v * .17, a = 54.72 + v * .08, b = 56.50 - v * .08, c = COL[R() * 6 | 0];
    K.tube('plain', [[54.535, y0, z0], [54.60, y0 - .004, z0], [a, y0 * .62 + .01, z0 + (z1 - z0) * .12], [a + .13, f + .022, z0 + (z1 - z0) * .30], [a + .28, f, z0 + (z1 - z0) * .52], [55.45, f, z1], [55.95, f, z1], [b - .12, f, z1], [b + .06, f + .03 + v * .02, z1 + (z2 - z1) * .3], [56.70 - v * .02, y2 * .72, z2 * .85 + z1 * .15], [56.80, y2 - .01, z2], [56.88, y2, z2]], r, { n: K.hi ? 44 : 20, col: c });
    K.cyl('steel', 56.855, y2, z2, r * 1.7, .07, { axis: 'x', seg: 10, col: 0xc8d0d8 }); }
  // 兩道壓線條把線束固定在地毯上
  for (const x of [55.50, 56.02]) { K.box('tbrz', x, G + .046, 0, .05, .010, 2.44, { col: LB, b: .003 }); both(s => { K.box('tbrz', x, G + .024, s * 1.215, .05, .048, .012, { col: LB, b: 0 }); K.box('tbrz', x, G + .004, s * 1.245, .07, .008, .08, { col: LB, b: 0 }); K.cyl('steel', x, G + .011, s * 1.25, .010, .006, { seg: 6 }); }); }
}
/** 盡頭：巨環、從椅背往上爬的纜線、弧形的機櫃牆 */
function core(K, lv) {
  const X = 76, Y = 21.5, seg = K.hi ? 56 : 28, ring = (Q, R, w, d, col, o = {}) => { for (let i = 0; i < seg; i++) { const a = (i + .5) / seg * 2 * PI, L = 2 * PI * R / seg; if (o.gap && i % o.gap === 0) continue; Q.box(o.m || 'paint', 0, cos(a) * R, sin(a) * R, d, w, L * .975, { rx: a, col: i % 4 ? col : 0xb0bac6, b: .04 }); if (i % 2 === 0) { Q.box('steel', -d / 2 - .06, cos(a) * R, sin(a) * R, .12, w * .56, L * .6, { rx: a, col: 0x8a949e, b: .02 }); if (Q.hi) for (const e of [-1, 1]) Q.cyl('steel', -d / 2 - .13, cos(a) * (R + e * w * .18), sin(a) * (R + e * w * .18), .07, .05, { axis: 'x', seg: 8, col: 0xc8d0d8 }); } else { Q.box('plain', -d / 2 - .02, cos(a) * R, sin(a) * R, .05, w * .4, L * .7, { rx: a, col: DK, b: 0 }); Q.box('neon', -d / 2 - .05, cos(a) * R, sin(a) * R, .02, .06, L * .6, { rx: a, col: IC, k: 1.6, b: 0 }); } } };
  K.at(X, Y, 0); ring(K, 17.6, 2.4, 3.0, WH); for (let i = 0; i < 90; i++) { const a = i / 90 * 2 * PI; if (K.hi || i % 2) K.box('neon', -1.55, cos(a) * 16.32, sin(a) * 16.32, .05, .05, .9, { rx: a, col: 0xcfeaff, k: 2, b: 0 }); }
  for (let i = 0; i < 12; i++) { const a = i * PI / 6 + PI / 12, c = cos(a), s = sin(a); if (c < -.6) continue; K.bar('paint', [0, c * 18.8, s * 18.8], [1.5, c * 25, s * 25], 1.0, { col: 0x9aa4b2 }); K.bar('steel', [-.4, c * 18.8, s * 18.8], [.8, c * 27, s * 27], .22); for (let j = 0; j < 3; j++) K.box('paint', .4 + j * .3, c * (20 + j * 1.8), s * (20 + j * 1.8), 1.5, .3, 1.5, { rx: a, col: GR, b: .03 }); }
  cradle(K, X, Y);
  // 反向轉動的內環
  const mk = (R, w, d, v, col) => { const g = new THREE.Group(), Q = new Kit(K.M, K.hi, []); Q.alias = K.alias; Q.cast = false; Q.flat = true; Q.at(0, 0, 0); ring(Q, R, w, d, col, { gap: 7 }); Q.build(g); g.position.set(X - 1.2, Y, 0); lv.g.add(g); lv.anim.push((t, dt) => { g.rotation.x += dt * v; }); }; mk(14.4, 1.1, 1.2, .05, 0xc8d2de); mk(12.4, .6, .8, -.09, 0xe0c8a0); veil(lv, X - .2, Y, 0, 16.2); nulla(lv, X - 4, Y, 0, 4.6);
  // 纜線：椅背 → 地面 → 巨環
  const R = rng(3), n = K.hi ? 34 : 14; K.at(0, 0, 0); chairWires(K, R);
  for (let i = 0; i < n; i++) { const s = (i / (n - 1) - .5) * 2, r = .04 + R() * .04, z = s * 9, y = .95 + (i % 2) * .22, k = floor(i * 36 / n), jz = (floor(k / 3) - 5.5) * .235; K.tube('plain', [[57.90, .34 + (k % 3) * .26, jz], [58.08, .33 + (k % 3) * .26, jz], [58.8, .22 + (k % 3) * .20, s * 1.7], [60.4, r + .06, s * 3.0], [61.4, r + .02, s * 3.7], [64, r + .02, s * 5.4], [68, r + .02, s * 7.8], [70.4, r + .02, s * 8.7], [71.5, r + .07, z], [72.3, .5 + r + .06, z], [72.7, y - .10, z], [73.0, y, z]], r, { n: 34, col: [0x1c2228, 0x2a323a, 0x6a2a22, 0x20485e, 0x3a3f46][i % 5] }); K.cyl('steel', 72.94, y, z, r * 1.7, .14, { axis: 'x', seg: 12, col: 0xc8d0d8 }); K.cyl('plain', 72.99, y, z, r * 2.3, .05, { axis: 'x', seg: 12, col: DK }); }
  // 壓線條：把地上的纜線固定住
  for (const [x, w] of [[61.4, 3.75], [66, 6.75], [70.4, 8.75]]) { K.box('steel', x, .185, 0, .12, .03, w * 2, { col: 0x8a949e, b: .004 }); both(s => { K.box('steel', x, .10, s * w, .12, .20, .05, { col: 0x8a949e, b: .004 }); K.box('steel', x, .012, s * (w + .10), .16, .024, .22, { col: 0x8a949e }); K.cyl('steel', x, .032, s * (w + .13), .024, .02, { seg: 6 }); }); }
  // 弧形機櫃牆：環抱椅子，在場外
  for (let i = 0; i < 9; i++) { const q = abs(i - 4) - 2, e = i > 4 ? 1 : -1; if (q < 0) continue; const a = e * [.20, .45, .70][q], cx = [70.6, 69.0, 66.6][q], cz = e * [22.8, 29.4, 35.6][q]; K.at(cx, 0, cz, -a - H2); K.box('paint', 0, 3.1, 0, 5.8, 6.2, 1.8, { col: 0xc4cdd8, b: .04 }); K.box('plain', 0, 3.0, .91, 5.4, 5.6, .06, { col: DK, b: 0 }); const rr = rng(i + 2); for (let c = 0; c < 6; c++) for (let j = 0; j < (K.hi ? 15 : 7); j++) { const h = K.hi ? .37 : .79, X0 = -2.25 + c * .90, Y0 = .42 + j * h; K.box('paint', X0, Y0, .96, .84, h * .86, .06, { col: rr() < .15 ? 0xe0c8a0 : [0xd4dce6, 0xb8c4d0, 0x98a6b4][rr() * 3 | 0], b: .006 }); K.box('plain', X0, Y0, .995, .30, .05, .02, { col: 0x2a323a, b: 0 }); if (rr() < .5) K.box('neon', X0 + .33, Y0, .995, .04, .04, .01, { col: rr() < .15 ? 0xffb060 : IC, k: 1.6, b: 0 }); } K.box('neon', 0, 6.22, .7, 5.6, .03, .06, { col: IC, k: 1.5, b: 0 }); scr(K, ['habit', 'city', 'why', 'sum', 'wave'][i % 5], 0, 4.0, 1.06, 2.6); }
  (lv.src2 ||= []).push([57, 6, 0, 0xcfeaff, 60], [66, 6, 15, 0x9fd8ff, 40], [66, 6, -15, 0x9fd8ff, 40]);
}
export function postNulla(lv, K) {
  city(lv); ground(lv); towers(lv); const hx = c => [c, 0xe6edf4, 0xb8c4d2]; greenery(lv); motes(lv, [...BITS.map(([i, , x, z, w, d]) => [x, z, w, d, hx(MEM[i][2]), 34, 0, 9]), ...FLOORS.map(([i, m, x, z, w, d, c]) => [x, z, w, d, hx(MEM[i][2]), 60 + (w + d) * 2.2, 0, 11]), ...DIO.map(([i, x, y, z]) => [x, z, 20, 13, hx(MEM[i][2]), 70, y, 16]), [54, 0, 26, 26, [0xffffff, 0x9fdcff, 0xe0c8a0], 130, 0, 18]]);
  threads(lv, [...FLOORS.map(([i, , x, z, w, d]) => [x, z, min(w, d) * .45, MEM[i][2]]), ...DIO.map(([i, x, , z]) => [x, z, 6, MEM[i][2]]), [54, 0, 3, 0xffffff]]);
  for (const [i, , x, z] of FLOORS) lv.src.push({ x, y: 4.4, z, c: MEM[i][2], k: 42 }); for (const [x, y, z, c, k] of lv.src2 || []) lv.src.push({ x, y, z, c, k }); glows(lv, lv.glow || []);
}
