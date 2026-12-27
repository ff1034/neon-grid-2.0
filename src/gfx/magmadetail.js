// 第 5 章的第二層細節：生產線上方的手臂龍門架、臉部掃描光、出渣道、掛管與軟管、地面雜物、警示燈、監視器
import * as THREE from 'three';
import { DECAL as D } from './kit.js';
import { truss, haz } from './grid.js';
import { beacon, fan, sparks, cones } from './scenic.js';
import { MK, sub, arms, spill } from './magmafx.js';
import { stack, panelbox } from './magmaprops.js';
const { PI, abs, floor, max, min, round, sin, cos } = Math, H2 = PI / 2, YE = 0xd0951c, DK = 0x22262b, GR = 0x59636c, LT = 0x9aa3ab, ST = 0x4c545c, RU = 0x5a6872, OR = 0xff8a3a, WA = 0xffd0a0, CR = 0xb8bcbc;
const both = f => { for (const s of [1, -1]) f(s); }, ry = s => s > 0 ? 0 : PI, rng = s => { s = (abs(s * 7919 | 0) + 13) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

/** 生產線：每條輸送帶上方一組龍門架，倒掛的手臂替臉上零件 */
function gantries(K, lv) {
  for (const z of [-13, 0, 13]) for (const x of [84.5, 91, 97.5, 104]) {
    K.at(x, 0, z); const W = 1.55, H = 4.5; both(s => { K.box('paint', 0, H + .12, s * W, .26, .3, .26, { col: YE }); K.bar('steel', [0, H, s * W], [0, 14.6, s * W], .09, { col: DK }); K.box('coat', 0, H + .3, s * W, .4, .1, .4, { col: DK }); }); K.box('paint', 0, H, 0, .5, .34, 2 * W + .3, { col: 0xb8622a, b: .04 }); haz(K, .256, H, 0, 2 * W, .24, { ry: H2 }); haz(K, -.256, H, 0, 2 * W, .24, { ry: -H2 }); K.box('neon', .5, H - .24, 0, .14, .05, 1.6, { col: 0xffffff, k: 2.2, b: 0 }); K.box('coat', .5, H - .17, 0, .3, .1, 1.8, { col: DK }); K.box('coat', .38, H - .05, 0, .3, .2, .3, { col: DK }); K.tube('plain', [[-.1, H + .2, .5], [-.4, H + 1.2, .4], [-.1, H + 2.6, .2], [0, 14, 0]], .05, { col: 0x2a2e32, n: 14 }); stack(K, 0, H + .16, .8);
  }
  arms(lv, [-13, 0, 13].flatMap((z, j) => [84.5, 91, 97.5, 104].filter((_, i) => !lv.mobile || (i + j) % 2 === 0).map((x, i) => ({ x, y: 4.32, z, ry: i % 2 ? .2 : PI + .2, s: .92, col: [0xe08a1c, 0xd8d2c6][(i + j) % 2], hang: true, tool: ['weld', 'grip', 'paint', 'grip'][(i + j) % 4], ph: i * 2.1 + j, sw: .7, reach: -.1 }))));
  // 掃描光門：藍色光幕
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, 1.1, 1.9), transparent: true, opacity: .16, side: 2, blending: THREE.AdditiveBlending, depthWrite: false }), S = []; for (const z of [-13, 0, 13]) for (const x of [87.8, 101]) { K.at(x, 0, z); both(s => { K.box('paint', 0, 1.1, s * .98, .34, 2.2, .2, { col: CR, b: .04 }); K.box('neon', 0, 1.6, s * .874, .06, 1, .01, { col: 0x5ad0ff, k: 2.6, b: 0 }); K.box('coat', 0, .06, s * .98, .5, .12, .36, { col: DK }); }); K.box('paint', 0, 2.26, 0, .4, .3, 2.2, { col: 0xb8622a, b: .05 }); both(s => { K.box('coat', s * .22, 2.72, 0, .06, .56, 1.2, { col: DK }); K.quad('mlit', s * .256, 2.72, 0, 1.1, .5, MK[s > 0 ? 'board' : 'code'], { ry: s * H2 }); }); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1).rotateY(H2), m.clone()); p.position.set(x, 1.52, z); lv.g.add(p); S.push(p); } lv.anim.push(t => S.forEach((p, i) => { p.material.opacity = .10 + .10 * abs(sin(t * 2.2 + i * 1.3)); }));
}
/** 高爐出渣道：格柵蓋著發亮的溝，從北緣流進熔岩河 */
function slag(K, lv) {
  K.at(47, 0, -18); K.box('concrete', 0, .02, 0, 2, .05, 4.1, { col: 0x5a4a42, b: 0 }); K.box('neon', 0, .05, 0, 1.1, .02, 4.1, { col: 0xff6a18, k: 2.4, b: 0 }); for (let i = 0; i < 22; i++) K.box('steel', 0, .075, -2 + i * .19, 1.24, .03, .045, { col: 0x3a3430, b: 0 }); both(s => { K.box('coat', s * .68, .07, 0, .16, .06, 4.1, { col: ST, b: 0 }); K.quad('decal', s * 1.05, .055, 0, 4.1, .22, D.hazard, { rx: -H2, ry: H2 }); }); K.box('concrete', 0, -.3, -2.3, 2, .5, .7, { col: 0x5a4a42 }); spill(lv, 47, -.1, -20.7, 1.2, 4.3, PI);
  K.box('coat', 0, .9, -2.05, 2.3, .08, .08, { col: YE });
}
/** 牆柱與空處的小東西 */
function clutter(K, lv) {
  const cone = (x, z) => { K.at(x, 0, z); K.box('plain', 0, .02, 0, .36, .04, .36, { col: 0x2a2a2c }); K.cyl('paint', 0, .3, 0, .14, .54, { rt: .03, seg: 14, col: 0xe8601c }); K.cyl('paint', 0, .34, 0, .108, .1, { rt: .086, seg: 14, col: 0xf0ece4 }); }, ext = (x, y, z, a) => { K.at(x, y, z, a); K.box('coat', 0, 0, -.1, .3, .7, .04, { col: 0xf0ece4 }); K.cyl('paint', 0, -.03, .02, .1, .46, { seg: 14, col: 0xc02a1a }); K.cyl('steel', 0, .24, .02, .05, .1, { seg: 10, col: DK }); }, barrel = (x, z, c, y = 0) => { K.at(x, y, z, x); K.cyl('paint', 0, .45, 0, .3, .88, { seg: 20, col: c }); for (const h of [.04, .32, .6, .88]) K.ring('steel', 0, h, 0, .3, .018, { col: DK }); K.cyl('steel', .14, .9, 0, .04, .03, { seg: 8 }); K.quad('magdecal', 0, .45, .304, .34, .34, MK.flame); };
  for (const [x, z] of [[-57.5, 1.2], [-57.2, 6.4], [-24.4, -10], [-6.6, 10.2], [9.7, -9.2], [34.4, 3.6], [51.6, -17.3], [42.6, -17.4], [64.6, 2.3], [79.2, -9.4], [105.4, 3.2]]) cone(x, z);
  for (const [x, z, c] of [[-73.8, 9.8, 0x3a5a70], [-73.1, 10.5, 0xa8401c], [-21.2, 20.7, 0x3a5a70], [-20.5, 21.1, 0xa8401c], [15.2, 12.2, 0x6a7a3a], [33.1, -19.1, 0xa8401c], [61.1, 19, 0x3a5a70], [60.4, 19.3, 0x3a5a70], [73.4, 20.8, 0xa8401c], [112.9, -20.6, 0x3a5a70]]) barrel(x, z, c);
  // 軟管捲、滅火器、面板
  both(s => { ext(-75.7, .72, s * 4.9 + (s > 0 ? 0 : 0), H2); ext(71.7, 1.3, s * 3.9, -H2); ext(72.95, 1.3, s * 3.9, H2); }); K.at(0, 0, 0); for (const [x, z, a] of [[-53.4, -5.6, 0], [-20.8, 8.3, H2], [14.8, -6.2, -H2], [33.2, 11.4, H2], [60.8, -6.4, -H2], [74, 4.6, H2], [111.9, 0, -H2]]) { K.at(x, 0, z, a); panelbox(K, 0, 0); }
  // 地上的電纜與過線槽
  for (const [a, b] of [[[-10.5, -13], [-10.5, -20]], [[-14, 7.5], [-14, 17]], [[4, 14.8], [4, 20.6]], [[53, .7], [56, 11.6]], [[88, -14.6], [88, -20.4]]]) { K.zone(a[0]); for (const e of [a, b]) { K.box('coat', e[0] + .09, .07, e[1], .46, .14, .30, { col: GR, b: .02 }); K.box('paint', e[0] + .09, .143, e[1], .36, .012, .20, { col: YE, b: .004 }); } const n = 3; for (let i = 0; i < n; i++) { const o = i * .09, m = [(a[0] + b[0]) / 2 + .4 + o, .035, (a[1] + b[1]) / 2]; K.tube('plain', [[a[0] + o, .035, a[1]], m, [b[0] + o * 2, .035, b[1]]], .028, { col: [0x1a1c1e, 0x8a3a1c, 0x1a1c1e][i] }); } }
  // 組裝廠：懸掛的看板、溫度牌、面罩海報
  const hang = (n, x, y, z, a, w, h) => { K.at(x, y, z, a); K.box('coat', 0, 0, 0, w + .16, h + .16, .14, { col: DK, b: .03 }); both(s => { K.quad('mlit', 0, 0, s * .076, w, h, MK[n], { ry: ry(s) }); K.cyl('steel', s * w * .4, (14.8 - y) / 2, 0, .02, 14.8 - y, { seg: 5, col: DK }); }); }; hang('board', -5, 5.4, 2.6, H2, 3.2, 1.6); hang('temp', 9.8, 5.4, 1.5, -H2, 3, 1.5); hang('shift', -60, 5.2, -4, H2, 3, 1.5); hang('temp', 41, 5.6, -3, H2, 3, 1.5); hang('board', 80.6, 6, 5, H2, 3.4, 1.7); hang('face', 92.4, 6.6, 6.6, H2, 3, 3); hang('face', 92.4, 6.6, -6.6, H2, 3, 3); hang('id7', 78, 5.4, -10, H2, 2.4, 1.2);
  // 從風管接到機台的排氣管
  for (const [x, z, y] of [[-14, 5, 4], [82, -18, 3.5], [88, 19, 4.3], [106.99, 18, 4.2]]) { K.zone(x); const Z = z > 0 ? 9.6 : -9.6; K.tube('steel', [[x, y, z], [x, 9, z], [x, 12.4, z + (Z - z) * .3], [x, 13.4, Z]], .28, { col: 0x8b857e, n: 20 }); }
  // 移動平台的停靠區與路線
  for (const [x, z, a] of [[-50.7, 5, 0], [-21.3, 5, PI], [15.3, -10, 0], [32.7, -10, PI]]) { K.at(x, .021, z, a); K.quad('decal', 0, 0, 0, 3.8, .5, D.hazard, { rx: -H2, ry: H2 }); both(s => { K.box('coat', .3, .6, s * 2.25, .26, 1.2, .26, { col: YE, b: .03 }); K.box('neon', .3, 1.24, s * 2.25, .18, .08, .18, { col: 0x60ff9a, k: 2, b: 0 }); }); } K.at(-51.6, 2.6, 7.6, H2); K.cyl('steel', 0, -1.1, 0, .05, 3, { seg: 8, col: DK }); both(s => K.quad('mlit', 0, .3, s * .05, 2, .5, MK.mv, { ry: ry(s) })); K.box('coat', 0, .3, 0, 2.1, .6, .09, { col: DK }); K.at(13.8, 2.6, -13, H2); K.cyl('steel', 0, -1.1, 0, .05, 3, { seg: 8, col: DK }); both(s => K.quad('mlit', 0, .3, s * .05, 2, .5, MK.mv, { ry: ry(s) })); K.box('coat', 0, .3, 0, 2.1, .6, .09, { col: DK });
  // 移動平台上方的軌道：吊在桁架上
  for (const [x0, x1, z] of [[-51, -21, 5], [15, 33, -10]]) { K.zone((x0 + x1) / 2); both(s => { const q = z + s * 1.4; K.box('coat', (x0 + x1) / 2, 8.1, q, x1 - x0, .1, .34, { col: YE, b: 0 }); K.box('coat', (x0 + x1) / 2, 8.3, q, x1 - x0, .36, .1, { col: ST, b: 0 }); K.box('coat', (x0 + x1) / 2, 8.5, q, x1 - x0, .08, .34, { col: ST, b: 0 }); for (let x = x0 + 1.5; x < x1; x += 5.4) { K.bar('steel', [x, 8.5, q], [x, 14.8, q], .08, { col: DK }); } }); for (let x = x0 + 1.5; x < x1; x += 5.4) { K.box('coat', x, 8.56, z, .12, .12, 3.2, { col: ST, b: 0 }); K.bar('steel', [x, 8.6, z - 1.4], [x + 2.6, 14.8, z + 1.4], .05, { col: DK }); } }
}

export function magmaDetail(K, lv) {
  gantries(K, lv); slag(K, lv); clutter(K, lv);
  for (const [x, y, z] of [[-75.4, 7.1, 4.6], [-75.4, 7.1, -4.6], [71.5, 4.9, 3.6], [71.5, 4.9, -3.6], [44.4, 4.3, 20.2], [49.6, 4.3, 20.2]]) beacon(lv, x, y, z, 0xffa020);
  sparks(lv, [[-14, 1.5, 5], [90.4, 1.6, 0], [84, 1.6, -13], [8, 11, -14]], 0xffd090);
  for (const [z, s] of [[-14, 1], [-5.5, 1], [6, 1], [14, 1]]) fan(lv, 113.7, 12.6, z, -H2, 1.3, 2.4);
}
