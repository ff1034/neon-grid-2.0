// 第 4 章的第二層細節：眺望台的支撐與頂棚、甲板外側安全網、船身管線、橋頭門架、塔台陽台、室內設備
import { DECAL as D } from './kit.js';
import { both, rng, haz, truss, fl } from './grid.js';
import { beacon } from './scenic.js';
import { SK, sub } from './skyfx.js';
const { PI, abs, floor, max, min, round, sin, cos, hypot } = Math, H2 = PI / 2, WH = 0xd3d9dd, NV = 0x27405a, OR = 0xd8662a, DK = 0x22282f, GR = 0x5a6670, LT = 0x9aa3ab, ICE = 0x9fe0ff, AM = 0xffb040;
const ry = s => s > 0 ? 0 : PI, mid = b => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.z1 - b.z0];

/** 直立爬梯，面向 +z */
const ladder = (K, x, y0, y1, z, cage) => { both(s => K.box('steel', x + s * .24, (y0 + y1) / 2, z, .05, y1 - y0, .05, { col: LT, b: 0 })); for (let y = y0 + .2; y < y1; y += .32) K.box('steel', x, y, z, .46, .03, .03, { col: LT, b: 0 }); if (cage) for (let y = y0 + 2.2; y < y1; y += .9) { both(s => K.box('steel', x + s * .36, y, z + .32, .03, .06, .64, { col: OR, b: 0 })); K.box('steel', x, y, z + .64, .72, .06, .03, { col: OR, b: 0 }); } };
/** 欄杆（純外觀）：a→b */
const hand = (K, a, b, h = 1) => { const n = max(1, round(hypot(b[0] - a[0], b[2] - a[2]) / 1.6)), up = (p, d) => [p[0], p[1] + d, p[2]]; K.bar('steel', up(a, h), up(b, h), .05, { col: LT }); K.bar('steel', up(a, h * .5), up(b, h * .5), .03, { col: LT }); for (let i = 0; i <= n; i++) { const p = a.map((v, j) => v + (b[j] - v) * i / n); K.bar('steel', p, up(p, h), .045, { col: LT }); } };

/* ---------- 眺望台 ---------- */
/** 立柱：底板、螺栓、H 型鋼、警示環、柱頭 */
export function leg(K, b) {
  const [x, z] = mid(b), H = b.y1 - b.y0; K.at(x, .022, z); K.quad('decal', 0, 0, 0, 1.5, 1.5, D.ao, { rx: -H2 }); K.at(x, b.y0, z); K.box('steel', 0, .04, 0, .86, .08, .86, { col: 0x6a7681 }); both(p => both(q => K.cyl('steel', p * .34, .1, q * .34, .045, .07, { seg: 6, col: LT }))); both(s => K.box('paint', s * .17, H / 2, 0, .07, H, .42, { col: WH, b: .01 })); K.box('paint', 0, H / 2, 0, .32, H, .09, { col: 0xb4bec6, b: 0 }); both(s => { K.box('coat', s * .3, .26, 0, .2, .36, .06, { col: 0x6a7681, b: 0 }); K.box('coat', 0, .26, s * .3, .06, .36, .2, { col: 0x6a7681, b: 0 }); for (const y of [.85, 1.05]) K.box('coat', s * .211, y, 0, .012, .1, .43, { col: OR, b: 0 }); }); K.box('paint', 0, H - .1, 0, .7, .2, .7, { col: NV, b: .02 });
}
/** 眺望台：樑、斜撐、頂棚、觀測設備、探照燈、名牌 */
export function lookout(K, lv, b, i) {
  const [x, z, w, d] = mid(b), y = b.y1, out = z < 0 ? -1 : 1, H = y - .25; K.zone(x); K.at(x, 0, z); const X = w / 2 - .4, Z = d / 2 - .4, up = min(2.5, H - 1.1);
  both(s => { K.box('paint', 0, H - .2, s * Z, w, .36, .22, { col: NV, b: .02 }); K.box('paint', s * X, H - .2, 0, .22, .36, d, { col: NV, b: .02 }); });
  both(s => { const q = 1.5; both(p => { K.bar('coat', [p * X, up, s * Z], [p * (X - q), H - .3, s * Z], .16, { col: 0x6a7681 }); K.bar('coat', [s * X, up, p * Z], [s * X, H - .3, p * (Z - q)], .16, { col: 0x6a7681 }); }); });
  K.box('coat', 0, H - .34, 0, w - .4, .06, 1.1, { col: DK, b: 0 }); for (let k = 0; k < 4; k++) K.cyl('plain', 0, H - .28, -.36 + k * .24, .05, w - .5, { axis: 'x', seg: 6, col: [OR, DK, 0x2f6a94, DK][k] }); both(s => { K.box('coat', s * w * .24, H - .42, 0, 1.5, .1, .3, { col: DK, b: .02 }); K.box('neon', s * w * .24, H - .48, 0, 1.3, .03, .2, { col: 0xfff0d8, k: 1.7, b: 0 }); });
  K.box('paint', 0, H + .1, 0, w + .12, .1, d + .12, { col: OR, b: 0 }); both(s => { haz(K, 0, H - .02, s * (d / 2 + .075), w, .2, { ry: ry(s) }); });
  // 頂棚：只蓋外側一半，留出射擊視野
  const cz = out * d * .24, cw = w * .72, cd = d * .46, T = y + 2.85; both(p => both(q => { const px = p * (cw / 2 - .15), pz = cz + q * (cd / 2 - .15); K.cyl('paint', px, y + 1.42, pz, .06, 2.85, { seg: 10, col: WH }); K.cyl('coat', px, y + .06, pz, .15, .12, { seg: 12, col: NV }); K.bar('paint', [px, T - .7, pz], [px - p * .7, T - .06, pz], .05, { col: LT }); })); K.box('paint', 0, T + .06, cz, cw + .5, .1, cd + .5, { col: WH, b: .03, rx: out * .05 }); K.box('coat', 0, T + .02, cz, cw + .56, .06, cd + .56, { col: NV, b: 0, rx: out * .05 }); K.box('neon', 0, T - .05, cz, cw - 1, .03, .12, { col: 0xfff0d8, k: 1.4, b: 0, rx: out * .05 }); for (let k = 0; k <= 5; k++) K.box('paint', -cw / 2 + k * cw / 5, T - .06, cz, .08, .14, cd + .3, { col: 0xb4bec6, b: 0, rx: out * .05 }); both(q => K.box('paint', 0, T - .1, cz + q * (cd / 2 - .15), cw + .2, .12, .1, { col: 0xb4bec6, b: 0 })); for (let k = 0; k < 3; k++) K.box('glass', -cw / 3 + k * cw / 3, T + .13, cz, cw / 3 - .3, .04, cd - .3, { col: 0x122a48, b: 0, rx: out * .05 });
  // 觀測望遠鏡、天線、編號
  const tx = w / 2 - 1, tz = out * (d / 2 - .8); K.cyl('coat', tx, y + .5, tz, .1, 1, { rt: .06, seg: 10, col: NV }); K.cyl('paint', tx, y + 1.18, tz, .13, .62, { axis: 'x', seg: 14, col: WH }); K.cyl('glass', tx + .32, y + 1.18, tz, .11, .03, { axis: 'x', seg: 14, col: 0x1c3448 }); K.cyl('steel', -cw / 2, T + 1.1, cz, .025, 2.1, { seg: 6 }); K.cyl('neon', -cw / 2, T + 2.18, cz, .06, .1, { seg: 8, col: 0xff4030, k: 2.4 });
  const F = -out; K.box('coat', 0, H + .13, F * (d / 2 + .1), 3.2, .7, .05, { col: DK, b: .02 }); K.quad('skydecal', .3, H + .13, F * (d / 2 + .13), 2, .5, SK.gun, { ry: ry(F), col: 0xe8edf0 }); K.quad('decal', -F * 1.15, H + .13, F * (d / 2 + .131), .3, .45, D['n' + (i + 1)], { ry: ry(F), col: 0xffb040 }); K.box('neon', 0, H - .24, F * (d / 2 + .12), 3, .03, .02, { col: AM, k: 1.8, b: 0 });
  K.at(x, 0, z + out * (d / 2 + .02), ry(out)); ladder(K, -w * .3, .1, y + .9, .12, true);
  const g = sub(lv, k => { k.cyl('coat', 0, .3, 0, .16, .6, { rt: .1, seg: 10, col: NV }); k.box('coat', 0, .62, 0, .8, .08, .12, { col: GR }); both(s => k.box('coat', s * .38, .8, 0, .06, .42, .12, { col: GR })); k.cyl('paint', 0, .86, -.05, .3, .5, { axis: 'z', seg: 20, col: WH }); k.cyl('neon', 0, .86, -.31, .26, .03, { axis: 'z', seg: 20, col: 0xfff2dc, k: 2.6 }); k.ring('steel', 0, .86, -.31, .3, .03, { rx: 0 }); }); g.position.set(x + w / 2 - .6, y, z - out * (d / 2 - .6)); lv.g.add(g); lv.anim.push(t => { g.rotation.y = -H2 + sin(t * .22 + i * 2) * .9; });
}
/** 坡道：側樑、踏板下的交叉撐、扶手燈 */
export function stair(K, r) {
  const w = r.x1 - r.x0, h = r.y1 - r.y0, at = t => [r.x0 + w * t, r.y0 + h * t]; K.zone(r.x0); K.at(0, 0, 0); for (const z of [r.z0 + .12, r.z1 - .12]) { const [a, b] = at(.06), [c, d] = at(1); K.bar('paint', [a, b - .32, z], [c, d - .32, z], .2, { col: NV }); for (let i = 1; i < 7; i++) { const [x, y] = at(i / 7); K.box('neon', x, y + .1, z + (z < (r.z0 + r.z1) / 2 ? -.14 : .14), .3, .05, .02, { col: AM, k: 1.8, b: 0 }); } }
  for (let i = 1; i < 6; i++) { const [x, y] = at(i / 6), [X, Y] = at((i + .8) / 6); if (y < 1) continue; K.bar('coat', [x, y - .38, r.z0 + .15], [X, Y - .38, r.z1 - .15], .08, { col: 0x6a7681 }); K.bar('coat', [x, y - .38, r.z1 - .15], [X, Y - .38, r.z0 + .15], .08, { col: 0x6a7681 }); }
}

/* ---------- 甲板與船身 ---------- */
/** 平台外側的安全網：斜伸的支架與網格 */
export function nets(K, b, slabs, arms) {
  const [x, z, w, d] = mid(b); if (w < 25 || d < 20) return; K.zone(x); K.at(0, 0, 0); K.flat = true; const hit = (X, Z) => slabs.some(s => s !== b && X > s.x0 - 1.6 && X < s.x1 + 1.6 && Z > s.z0 - 1.6 && Z < s.z1 + 1.6) || arms.some(a => abs(a[0] - X) < 4.6 && abs(a[1] - Z) < 9);
  const run = (ax, s) => { const L = ax ? w : d, n = round(L / 3), st = L / n, P = (p, o, y) => ax ? [x + p, y, z + s * (d / 2 + o)] : [x + s * (w / 2 + o), y, z + p]; for (let i = 0; i < n; i++) { const p = -L / 2 + (i + .5) * st, c = P(p, 1.4, 0); if (hit(c[0], c[2])) continue; const a = p - st / 2, e = p + st / 2; for (const q of [a, e]) { K.bar('paint', P(q, .05, -.3), P(q, 1.7, .12), .08, { col: WH }); K.bar('coat', P(q, .1, -.95), P(q, .95, -.09), .05, { col: 0x6a7681 }); } K.bar('paint', P(a, 1.7, .12), P(e, 1.7, .12), .06, { col: OR }); for (let k = 1; k < 5; k++) K.bar('plain', P(a, k * .34, -.3 + k * .084), P(e, k * .34, -.3 + k * .084), .018, { col: 0x3a434c }); for (let k = 1; k < 8; k++) K.bar('plain', P(a + st * k / 8, .05, -.3), P(a + st * k / 8, 1.7, .12), .018, { col: 0x3a434c }); } };
  K.cast = false; both(s => { run(true, s); run(false, s); }); K.cast = true; K.flat = false;
}
/** 船底側面：管線、檢修走道、散熱器、管制箱、垂掛天線 */
export function hull(K, b) {
  const [x, z, w, d] = mid(b); if (w < 25 || d < 20) return; const R = rng(b.x0 * 3 + 7); K.zone(x); K.flat = true; K.cast = false;
  for (const [s, ax] of [[1, 1], [-1, 1], [1, 0], [-1, 0]]) {
    const L = ax ? w : d, O = ax ? d : w, C = (k, y) => [k * O / 2, y]; K.at(x, 0, z, ax ? ry(s) : s * H2);
    // 第一、二層：橫向主管與支架、設備箱
    for (const [k, y0, h] of [[.93, -1.3, 2.2], [.74, -3.5, 2.6], [.46, -6.1, 2.6]]) { const Z = C(k)[0], l = L * k; K.cyl('steel', 0, y0 - h * .82, Z + .3, .13, l - 1, { axis: 'x', seg: 8, col: 0xb8c2c9 }); K.cyl('plain', 0, y0 - h * .68, Z + .24, .07, l - 1, { axis: 'x', seg: 6, col: OR }); for (let i = 0; i < l / 3.2 - 1; i++) { const X = -l / 2 + 3.2 + i * 3.2, c = R(), Y = y0 - h * .3; K.box('coat', X + 1.6, y0 - h * .75, Z + .2, .12, .5, .4, { col: DK, b: 0 }); if (c < .22) { K.box('paint', X, Y, Z + .3, 1.6, .7, .6, { col: 0xc4ccd2, b: .04 }); for (let q = 0; q < 5; q++) K.box('plain', X, Y - .24 + q * .12, Z + .61, 1.3, .05, .02, { col: 0x15181c, b: 0 }); } else if (c < .38) { K.cyl('paint', X, Y, Z + .45, .38, 1.9, { axis: 'x', seg: 16, col: R() < .5 ? OR : WH }); both(q => K.box('coat', X + q * .6, Y, Z + .3, .1, .86, .7, { col: DK, b: 0 })); } else if (c < .5) { K.box('paint', X, Y, Z + .1, .9, .6, .2, { col: NV, b: .02 }); K.box('neon', X, Y + .2, Z + .21, .5, .05, .02, { col: [0x40ff90, AM, ICE][R() * 3 | 0], k: 2, b: 0 }); } else if (c < .62) { K.cyl('steel', X, y0 - h - .7, Z - .4, .03, 1.6, { seg: 5 }); K.box('steel', X, y0 - h - 1.1, Z - .4, .7, .03, .03, { col: LT }); K.box('steel', X, y0 - h - 1.35, Z - .4, .45, .03, .03, { col: LT }); } } }
    // 第一層外的檢修走道
    const Z = O * .465 + .1, l = L * .8; K.box('metal', 0, -3.42, Z + .75, l, .06, 1.2, { col: 0x8f9ca6, b: 0 }); hand(K, [-l / 2, -3.4, Z + 1.32], [l / 2, -3.4, Z + 1.32], .95); for (let i = 0; i <= l / 4; i++) K.bar('coat', [-l / 2 + i * 4, -3.45, Z + 1.3], [-l / 2 + i * 4, -4.2, Z + .1], .07, { col: 0x6a7681 }); ladder(K, l * .32, -3.4, -.2, O / 2 + .16); K.quad('skydecal', -L * .16, -2.2, O * .465 + .13, 9, 1.125, SK.forte, { col: NV });
  }
  K.flat = false; K.cast = true;
}
/** 甲板地面：檢修蓋、格柵、線槽、消防櫃、繫纜樁 */
export function deckGear(K, b, lv) {
  const [x, z, w, d] = mid(b); if (w < 25 || d < 20) return; const R = rng(b.x0 + 91), inn = (X, Z) => lv.level.boxes.some(q => !q.slab && q.y0 < 1 && X > q.x0 - .9 && X < q.x1 + .9 && Z > q.z0 - .9 && Z < q.z1 + .9) || lv.level.ramps.some(q => X > q.x0 - 1 && X < q.x1 + 1 && Z > q.z0 - 1 && Z < q.z1 + 1), indoor = X => X > 61.5 && X < 85; K.zone(x);
  for (let i = 0; i < w * d / 46; i++) { const X = b.x0 + 2.5 + R() * (w - 5), Z = b.z0 + 2.5 + R() * (d - 5), c = R(); if (indoor(X) || abs(Z) < 2.4 || inn(X, Z)) continue; K.at(X, .014, Z, R() < .5 ? 0 : H2);
    if (c < .4) { K.box('coat', 0, 0, 0, 1.3, .02, 1.3, { col: 0x59656f, b: 0 }); K.box('steel', 0, .012, 0, 1.14, .02, 1.14, { col: 0x8f9ca6, b: 0 }); both(q => { K.box('plain', q * .4, .024, 0, .2, .006, .05, { col: 0x15181c, b: 0 }); both(p => K.cyl('steel', q * .5, .024, p * .5, .03, .015, { seg: 6 })); }); K.quad('decal', 0, .028, .3, .3, .3, D.hazard, { rx: -H2 }); }
    else if (c < .75) { K.box('plain', 0, 0, 0, 2.4, .016, .7, { col: 0x0e1114, b: 0 }); for (let q = 0; q < 16; q++) K.box('steel', -1.12 + q * .15, .012, 0, .04, .02, .66, { col: 0x7f8b95, b: 0 }); both(q => K.box('steel', 0, .014, q * .35, 2.44, .026, .05, { col: LT, b: 0 })); }
    else { K.box('coat', 0, .012, 0, 3.4, .05, .34, { col: DK, b: .015 }); both(q => K.box('coat', 0, .02, q * .14, 3.4, .04, .05, { col: OR, b: 0 })); K.box('plain', 0, .04, 0, 3.3, .03, .1, { col: 0x15181c, b: 0 }); } }
  // 外緣：線管、繫纜樁、消防櫃與救生圈
  both(s => { const Z = s * (d / 2 - .22); K.at(x, 0, z); K.cyl('steel', 0, .1, Z, .05, w - 1, { axis: 'x', seg: 6, col: 0xb8c2c9 }); K.cyl('plain', 0, .08, Z - s * .13, .035, w - 1, { axis: 'x', seg: 6, col: OR }); for (let i = 0; i < w / 3; i++) K.box('coat', -w / 2 + 1.5 + i * 3, .07, Z - s * .05, .1, .14, .3, { col: DK, b: 0 }); for (let i = 0; i < w / 10; i++) { const X = -w / 2 + 6.5 + i * 10; if (X > w / 2 - 2 || inn(x + X, z + s * (d / 2 - 1.2))) continue; K.at(x + X, 0, z + s * (d / 2 - .75), ry(-s)); if (i % 2) { K.box('coat', 0, .04, 0, .9, .08, .4, { col: DK }); both(q => { K.cyl('paint', q * .25, .2, 0, .09, .3, { seg: 12, col: OR }); K.cyl('paint', q * .25, .36, 0, .13, .05, { seg: 12, col: OR }); }); } else { K.box('paint', 0, .62, 0, .62, 1, .3, { col: 0xa82a1c, b: .03 }); K.box('glass', 0, .68, .155, .46, .66, .02, { col: 0x2a3a48 }); K.cyl('paint', 0, .62, .17, .07, .42, { seg: 10, col: 0xd8402a }); K.box('neon', 0, 1.15, 0, .5, .05, .2, { col: 0xff5a3a, k: 1.8, b: 0 }); both(q => K.box('coat', q * .24, .06, 0, .08, .12, .3, { col: DK })); } } K.at(x, 0, z); });
}
/** 橋頭門架 */
export function portal(K, x, z, half, dir) {
  K.zone(x); K.at(x, 0, z, -H2); both(s => { K.box('paint', s * (half + .5), 2.1, 0, .36, 4.2, .5, { col: WH, b: .04 }); K.box('coat', s * (half + .5), .3, 0, .5, .6, .7, { col: NV, b: .04 }); both(q => { haz(K, s * (half + .5), 1, q * .256, .36, .3, { ry: ry(q) }); K.box('neon', s * (half + .5), 2.6, q * .256, .06, 2, .02, { col: AM, k: 1.8, b: 0 }); }); K.bar('paint', [s * (half + .4), 3.2, 0], [s * (half - .5), 4, 0], .14, { col: LT }); });
  K.box('paint', 0, 4.35, 0, half * 2 + 1.5, .55, .6, { col: NV, b: .05 }); both(q => { K.box('coat', 0, 4.35, q * .31, 4, .42, .04, { col: DK, b: .01 }); K.quad('skydecal', 0, 4.35, q * .334, 1.68, .42, SK.mid, { ry: ry(q), col: 0xffd23a }); both(s => K.quad('skydecal', s * 1.55, 4.35, q * .334, .34, .34, SK.arrow, { ry: ry(q), rz: -H2, col: 0xffd23a })); both(s => K.box('neon', s * (half + .35), 4.35, q * .31, .3, .3, .03, { col: 0x40ff90, k: 1.8, b: 0 })); }); K.box('neon', 0, 4.05, 0, half * 2, .03, .16, { col: 0xfff0d8, k: 1.7, b: 0 }); both(s => { K.cyl('coat', s * half * .7, 4.72, 0, .12, .2, { seg: 12, col: DK }); K.cyl('neon', s * half * .7, 4.88, 0, .09, .14, { seg: 12, col: AM, k: 2.4 }); });
}

/* ---------- 指揮塔 ---------- */
export function facade(K, lv) {
  // 屋頂四周欄杆、風管、空調、碟形天線
  K.zone(73); K.at(0, 0, 0); const y = 7.6; both(s => { hand(K, [62.2, y, s * 21.8], [84.4, y, s * 21.8]); hand(K, [s < 0 ? 62.2 : 84.4, y, -21.8], [s < 0 ? 62.2 : 84.4, y, 21.8]); for (const [x, z] of [[67, 16.5], [79, 17], [73, 19]]) { K.box('paint', x, y + .7, s * z, 2.6, 1.3, 1.8, { col: 0xc4ccd2, b: .05 }); K.cyl('plain', x, y + 1.37, s * z, .62, .05, { seg: 18, col: 0x15181c }); for (let i = 0; i < 5; i++) K.box('plain', x, y + .35 + i * .15, s * z + .91, 2.2, .05, .02, { col: DK, b: 0 }); } K.box('steel', 73, y + .35, s * 14.6, 18, .5, .7, { col: 0xb8c2c9 }); for (let i = 0; i < 8; i++) K.box('steel', 64.6 + i * 2.4, y + .35, s * 14.6, .1, .6, .8, { col: 0x7f8b95, b: 0 }); });
  // 外牆：落水管、線槽、檢修梯、壁燈、監視器、門廊
  for (const [x, o] of [[62.05, -1], [84.25, 1]]) { K.at(x, 0, 0, o * H2); both(s => { for (const X of [5.2, 13.2]) { K.cyl('steel', s * X, 3.4, .3, .09, 6.8, { seg: 8, col: 0xb8c2c9 }); for (let i = 0; i < 4; i++) K.box('coat', s * X, .8 + i * 1.8, .24, .3, .08, .24, { col: DK, b: 0 }); } K.box('steel', s * 12.3, 5.35, .28, 17.5, .16, .3, { col: 0x7f8b95, b: 0 }); for (let i = 0; i < 3; i++) K.cyl('plain', s * 12.3, 5.46, .2 + i * .08, .035, 17.5, { axis: 'x', seg: 6, col: [OR, DK, 0x2f6a94][i] }); for (let i = 0; i < 3; i++) { const X = s * (6.4 + i * 5.6); K.box('coat', X, 4.75, .3, .5, .16, .4, { col: NV, b: .03 }); K.box('neon', X, 4.66, .32, .38, .02, .28, { col: 0xfff0d8, k: 2, b: 0 }); } K.box('paint', s * 16.6, 1.2, .35, 1.6, 2, .5, { col: 0xb4bec6, b: .04 }); K.box('paint', s * 16.2, 1.2, .61, .7, 1.7, .03, { col: 0xc4ccd2 }); K.quad('decal', s * 16.2, 1.5, .63, .34, .34, D.hazard, {}); K.box('coat', s * 3.8, 4.8, .5, .12, .12, .7, { col: DK }); K.box('paint', s * 3.8, 4.7, .9, .2, .18, .42, { col: WH, rx: .3 }); K.cyl('glass', s * 3.8, 4.62, 1.12, .06, .04, { axis: 'z', seg: 10, col: 0x0a1016 }); }); ladder(K, o * 18.6, .1, 8.5, .42, true);
    K.box('paint', 0, 4.28, .95, 8, .18, 1.9, { col: NV, b: .04 }); K.box('neon', 0, 4.17, 1.1, 6.6, .03, .16, { col: 0xfff0d8, k: 1.8, b: 0 }); both(s => { K.bar('steel', [s * 3.6, 4.4, 1.7], [s * 3.6, 6.4, .25], .05, { col: LT }); K.box('paint', s * 3.3, 2, .2, .4, 4, .5, { col: OR, b: .04 }); K.box('neon', s * 3.3, 2.2, .46, .06, 2.8, .02, { col: ICE, k: 1.8, b: 0 }); }); haz(K, 0, 4.28, 1.91, 8, .16); }
  // 塔頂管制艙：外圍陽台、室內燈光、碟形天線
  K.at(73, 7.55, 0); K.cyl('metal', 0, 12.6, 0, 6.6, .12, { seg: 8, col: 0x8f9ca6 }); const P = (r, y, i) => [cos(i * PI / 4 + PI / 8) * r, y, sin(i * PI / 4 + PI / 8) * r]; for (let i = 0; i < 8; i++) { hand(K, P(6.5, 12.66, i), P(6.5, 12.66, i + 1), .9); K.bar('coat', P(3.9, 11, i), P(6.4, 12.55, i), .16, { col: 0x6a7681 }); } K.cyl('neon', 0, 14.35, 0, 6.12, .12, { seg: 8, col: 0xffc890, k: 1.1 }); both(s => { K.cyl('steel', s * 3.2, 18.4, -1.5, .06, 2, { seg: 6 }); K.cyl('paint', s * 3.2, 19.3, -1.8, .7, .2, { axis: 'z', rt: .2, seg: 18, col: WH }); }); for (let i = 0; i < 6; i++) K.cyl('steel', cos(i * 1.05) * 4.4, 18.6, sin(i * 1.05) * 4.4, .025, 2.4, { seg: 5 });
}
/** 管制室：時區鐘、吊掛螢幕、中央圍欄、電纜槽 */
export function inside(K) {
  K.zone(73); K.at(83.66, 6.1, 0, -H2); for (let i = 0; i < 6; i++) { const X = -13.5 + i * 1.6 + (i > 2 ? 22.2 : 0) - (i > 2 ? 0 : 0); K.cyl('coat', X, 0, .06, .46, .1, { axis: 'z', seg: 24, col: DK }); K.cyl('neon', X, 0, .12, .39, .01, { axis: 'z', seg: 24, col: 0xdfeaf0, k: .55 }); K.bar('plain', [X, 0, .14], [X + sin(i * 1.7 + 1) * .24, cos(i * 1.7 + 1) * .24, .14], .03, { col: 0x0c1014 }); K.bar('plain', [X, 0, .14], [X + sin(2.2) * .32, cos(2.2) * .32, .14], .02, { col: OR }); }
  // 航圖桌上方的吊掛螢幕環
  K.at(75, 0, 0); both(s => { both(p => K.cyl('steel', p * 1.1, 6.2, s * 4.2, .035, 1.6, { seg: 6 })); K.box('coat', 0, 4.9, s * 4.2, 3.4, 1.3, .14, { col: 0x0d1013, b: .03 }); both(q => K.quad('skylit', 0, 4.9, s * 4.2 + q * .075, 3.1, 1.15 * .95, q > 0 ? SK.wind : SK.roster, { ry: ry(q) })); });
  // 中央區地燈與地面走線
  both(s => { K.at(75, .02, s * 5.9); K.box('neon', 0, 0, 0, 9, .012, .04, { col: ICE, k: 1.4, b: 0 }); K.at(69.5, .02, s * 3); K.box('coat', 0, 0, 0, .06, .012, 5.8, { col: 0xe8edf0, b: 0 }); }); for (const [z, n] of [[-13.5, 'b1'], [13.5, 'b2']]) fl(K, 69, z, 2.4, 2.4, SK[n], { mat: 'skydecal', y: .03, a: -H2, col: 0xe8edf0 });
  // 天花板風口
  for (let i = 0; i < 6; i++) { K.at(66 + (i % 3) * 7, 6.45, i < 3 ? -12.4 : 12.4); K.box('paint', 0, 0, 0, 1.3, .3, 1.3, { col: 0xb4bec6 }); for (let q = 0; q < 6; q++) K.box('plain', 0, -.16, -.5 + q * .2, 1.1, .02, .06, { col: 0x15181c, b: 0 }); }
}

/* ---------- 新設備 ---------- */
export const DETAIL_PROPS = {
  leg,
};
export function detail(K, lv, arms) {
  const S = lv.level.boxes.filter(b => b.slab); for (const b of S) { nets(K, b, S, arms); hull(K, b); deckGear(K, b, lv); } lv.level.boxes.filter(b => b.deck).forEach((b, i) => lookout(K, lv, b, i)); for (const r of lv.level.ramps) stair(K, r);
  for (const [x, z, h] of [[-45.6, 0, 2.6], [-30.4, 0, 2.6], [1.6, -13.5, 2.5], [22.4, -13.5, 2.5], [52.4, 0, 3]]) portal(K, x, z, h); facade(K, lv); inside(K); for (const [x, z] of [[62.2, -21.8], [84.4, 21.8]]) beacon(lv, x, 8.7, z, 0xff4030);
}
