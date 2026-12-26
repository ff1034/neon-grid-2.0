// 第 2 章起的場景零件。位置與大小都來自關卡的碰撞方塊；這裡只負責長相
import * as THREE from 'three';
import { DECAL as D } from './kit.js';
import { PROPS2, DRESS2, STYLE } from './themes2.js';
const { PI, abs, floor, max, min, round, sin, cos } = Math, YE = 0xc9981c, DK = 0x22262b, GR = 0x4a5259, LT = 0x9aa3ab;
const mid = b => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.z1 - b.z0, b.y1 - b.y0];
const rng = s => { s = (abs(s * 7919 | 0) + 13) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const ao = (K, x, z, w, d, y = .02) => { K.at(x, y, z); K.quad('decal', 0, 0, 0, w + .8, d + .8, D.ao, { rx: -PI / 2 }); };
/** 以長邊為 x 軸擺好，回傳 [長, 寬, 高] */
const lay = (K, b) => { const [x, z, w, d, h] = mid(b), ax = w >= d; if (b.y0 < .1) ao(K, x, z, w, d); K.at(x, b.y0, z, ax ? 0 : PI / 2); return ax ? [w, d, h] : [d, w, h]; };
const both = f => { for (const s of [1, -1]) f(s); };
const LAMP = [0x40ff90, 0xffb030, 0x50c8ff, 0xff4040];

export const PROPS = {
  /** 變壓器：散熱鰭片、瓷套管、警示標 */
  trafo(K, b) {
    const [L, W, H] = lay(K, b), R = rng(b.x0 * 3 + b.z0); K.box('coat', 0, .12, 0, L, .24, W, { col: DK }); K.box('coat', 0, H * .42, 0, L * .86, H * .62, W * .62, { col: 0x6b756c, b: .04 }); K.box('coat', 0, H * .75, 0, L * .92, .1, W * .7, { col: 0x59625a });
    const n = max(4, floor(L * .8 / .22)); both(s => { for (let i = 0; i < n; i++) K.box('coat', -L * .4 + L * .8 * i / (n - 1), H * .41, s * W * .405, .05, H * .5, W * .19, { col: 0x7a857b, b: 0 }); K.cyl('steel', 0, H * .66, s * W * .42, .045, L * .82, { axis: 'x', seg: 6, col: LT }); K.cyl('steel', 0, H * .17, s * W * .42, .045, L * .82, { axis: 'x', seg: 6, col: LT }); });
    for (let i = 0; i < 3; i++) { const x = (i - 1) * L * .27; for (let k = 0; k < 4; k++) K.cyl('plain', x, H * .79 + k * H * .045, 0, .15 - (k % 2) * .05, H * .045, { seg: 10, col: 0x8a4a30 }); K.ball('steel', x, H * .985, 0, .07, { col: 0xc8ced2 }); }
    both(s => { K.quad('decal', L * .18 * s, H * .38, s * W * .505, .8, .3, D.hazard, { ry: s > 0 ? 0 : PI }); K.box('neon', L * .36, H * .82, s * W * .3, .14, .05, .05, { col: LAMP[R() * 3 | 0], k: 1.8 }); });
  },
  /** 機櫃列：一格一格的門，指示燈 */
  rack(K, b) {
    const [L, W, H] = lay(K, b), n = max(1, round(L / .8)), w = L / n, R = rng(b.x0 + b.z0 * 5); for (let i = 0; i < n; i++) { const x = -L / 2 + w * (i + .5); K.box('coat', x, H / 2, 0, w - .03, H, W, { col: 0x2b3137, b: .02 }); both(s => { K.box('plain', x, H * .52, s * W * .5, w * .8, H * .84, .03, { col: 0x15181c }); for (let k = 0; k < 9; k++) { K.box('steel', x, H * (.16 + k * .085), s * (W * .5 + .015), w * .74, .03, .02, { col: 0x4c545b, b: 0 }); if (R() < .6) K.box('neon', x - w * .28 + R() * w * .3, H * (.2 + k * .085), s * (W * .5 + .022), .05 + R() * .08, .025, .01, { col: LAMP[R() * 3.2 | 0], k: 1.7, b: 0 }); } }); } K.box('coat', 0, H + .05, 0, L, .1, W * .6, { col: DK });
  },
  pipes(K, b) { const [L, W, H] = lay(K, b); for (let i = 0; i < 3; i++) { const z = (i - 1) * W * .3, r = min(.24, W * .15), y = H * (.42 + (i % 2) * .22); K.cyl('steel', 0, y, z, r, L, { axis: 'x', col: [0x8a7048, 0x59707c, 0x8a3a30][i] }); for (let k = 0; k <= floor(L / 2.4); k++) K.cyl('steel', -L / 2 + .3 + k * 2.4, y, z, r + .05, .09, { axis: 'x', col: 0x70787f }); } for (let k = 0; k <= floor(L / 3); k++) K.box('coat', -L / 2 + .2 + k * (L - .4) / max(1, floor(L / 3)), H * .3, 0, .12, H * .6, W, { col: DK }); K.ring('coat', L * .2, H * .98, -W * .3, .2, .03, { col: 0xb03028 }); K.cyl('steel', L * .2, H * .8, -W * .3, .03, .4, { seg: 6 }); },
  console(K, b) { const [L, W, H] = lay(K, b); K.box('coat', 0, H * .4, 0, L, H * .8, W * .7, { col: 0x39424a, b: .03 }); K.box('coat', 0, H * .86, 0, L + .06, .08, W * .9, { col: 0x59636c }); const n = max(1, floor(L / .9)); for (let i = 0; i < n; i++) both(s => { const x = -L / 2 + (i + .5) * L / n; K.box('plain', x, H + .22, s * W * .1, .74, .46, .05, { col: 0x0c0f12, rx: -s * .18 }); K.box('neon', x, H + .22, s * (W * .1 + .032), .66, .38, .01, { col: i % 2 ? 0x2a8fc0 : 0x2f9f70, k: .75, rx: -s * .18, b: 0 }); }); },
  bench(K, b) { const [L, W, H] = lay(K, b); K.box('steel', 0, H, 0, L, .06, W, { col: 0x8b949c }); both(s => K.box('coat', s * L * .38, H / 2, 0, .1, H, W * .8, { col: DK })); },
  shaft(K, b) { const [L, W, H] = lay(K, b); both(s => { K.box('coat', s * L * .47, H / 2, 0, .24, H, W, { col: YE, k: .8 }); for (let i = 0; i < 6; i++) K.box('steel', 0, H * (i + .5) / 6, s * W * .48, L, .07, .07, { col: LT }); }); K.box('plain', 0, H / 2, 0, L * .84, H, W * .84, { col: 0x15181b }); K.box('coat', 0, H, 0, L, .3, W, { col: DK }); K.box('neon', 0, H - .3, W * .5 + .02, .9, .16, .02, { col: 0x50ffa0, k: 1.6 }); },
  /** 電弧走廊旁的觀察窗 */
  screenWall(K, b) { const [L, W, H] = lay(K, b); K.box('coat', 0, .45, 0, L, .9, W, { col: 0x3b444c }); K.box('coat', 0, H - .12, 0, L, .24, W, { col: 0x3b444c }); const n = max(2, round(L / 2.2)); for (let i = 0; i <= n; i++) K.box('coat', -L / 2 + L * i / n, H / 2, 0, .16, H, W, { col: 0x4b555e }); for (let i = 0; i < n; i++) K.box('steel', -L / 2 + L * (i + .5) / n, H * .56, 0, L / n - .14, H * .66, W * .3, { col: 0x2b3640, k: .8 }); K.quad('decal', 0, .5, W / 2 + .012, L, .22, D.hazard); K.quad('decal', 0, .5, -W / 2 - .012, L, .22, D.hazard, { ry: PI }); },
  /** 反應爐：混凝土底座、發光爐心、環形支架、懸吊管線 */
  reactor(K, b) {
    const [L, W, H] = lay(K, b), r = L / 2; K.cyl('concrete', 0, .7, 0, r * 1.02, 1.4, { seg: 24, rt: r * .94, col: 0xaab0b4 }); K.cyl('coat', 0, 1.6, 0, r * .86, .4, { seg: 24, col: YE, k: .8 }); K.cyl('neon', 0, H * .5, 0, r * .42, H - 3, { seg: 20, col: 0x58d0ff, k: 1.5, open: true });
    for (let k = 0; k < 6; k++) { const y = 2.4 + k * (H - 4) / 5; K.ring('coat', 0, y, 0, r * .62, .22, { col: k % 2 ? 0x59636c : 0x39424a }); K.ring('neon', 0, y + .28, 0, r * .56, .035, { col: 0x9fe8ff, k: 1.8 }); } for (let k = 0; k < 8; k++) { const a = k * PI / 4; K.box('coat', cos(a) * r * .66, H / 2, sin(a) * r * .66, .3, H - 2, .42, { col: 0x4c565e, ry: -a }); K.box('coat', cos(a) * r * .9, 1.1, sin(a) * r * .9, .7, 2.2, .5, { col: 0x39424a, ry: -a, rz: .16 }); if (k % 2) K.cyl('steel', cos(a) * r * .84, H * .55, sin(a) * r * .84, .12, H * .8, { seg: 8, col: 0x8a7048 }); } K.cyl('coat', 0, H - .4, 0, r * .8, 1, { seg: 24, col: 0x39424a });
  },
  /** 電纜座：頭目戰要切斷的目標 */
  cable(K, b) { const [L, W, H] = lay(K, b); K.box('coat', 0, .2, 0, L, .4, W, { col: DK, b: .04 }); K.box('coat', 0, H * .45, 0, L * .66, H * .7, W * .66, { col: 0x8a6a1c, b: .06 }); for (let k = 0; k < 4; k++) { const a = k * PI / 2; K.at(...[(b.x0 + b.x1) / 2, b.y0, (b.z0 + b.z1) / 2], a); K.quad('decal', 0, H * .22, W * .335, L * .62, .26, D.hazard); K.box('neon', 0, H * .56, W * .335, L * .3, H * .22, .02, { col: 0xffc83a, k: 1.4 }); K.box('coat', L * .4, H * .3, W * .4, .16, H * .6, .16, { col: 0x59636c }); } for (let k = 0; k < 4; k++) K.cyl('plain', 0, H * .82 + k * .1, 0, .42 - (k % 2) * .12, .1, { seg: 12, col: 0x8a4a30 }); },
  /** 培養艙：外殼。裡面的人由 mech.js 放進去 */
  pod(K, b, lv) {
    const [x, z] = mid(b), H = b.y1 - b.y0, f = b.face || 1; ao(K, x, z, 1.4, 1.3); K.at(x, b.y0, z, f > 0 ? 0 : PI); K.cyl('coat', 0, .16, 0, .72, .32, { seg: 20, col: 0xc8d0d6 }); K.cyl('coat', 0, H - .18, 0, .7, .36, { seg: 20, col: 0xc8d0d6 }); K.ring('neon', 0, .34, 0, .6, .03, { col: 0x9fe8ff, k: 1.7 }); K.ring('neon', 0, H - .38, 0, .6, .03, { col: 0x9fe8ff, k: 1.7 }); K.box('coat', 0, H / 2, -.56, .9, H, .2, { col: 0x9aa4ac }); both(s => K.box('coat', s * .64, H / 2, -.2, .08, H, .5, { col: 0xb4bdc4 })); for (let i = 0; i < 3; i++) K.tube('plain', [[-.2 + i * .2, H - .2, -.6], [-.2 + i * .2, H + .5, -.7], [-.4 + i * .4, H + 1.6, -.4], [-.4 + i * .4, 5.2 - b.y0, 0]], .05, { col: DK });
    if (!b.empty) (lv.pods ||= []).push([x, b.y0 + .32, z, f]);
  },

};

/** 牆：踢腳、水平管線、間柱、汙漬。只畫比較大片的 */
export function wall(K, b, lv) {
  const [x, z, w, d, H] = mid(b), ax = w > d, L = ax ? w : d, T = ax ? d : w, th = lv.level.theme; if (L < 1.6) return; const R = rng(b.x0 * 3.1 + b.z0 * 7.7 + b.y0); K.at(x, b.y0, z, ax ? 0 : PI / 2);
  const S2 = STYLE[th], c = [S2 ? S2[0] : 0x59636c, 0, 0x8a7048];
  both(s => {
    const o = s * (T / 2 + .03); if (b.y0 < .1) { K.box('coat', 0, .14, o, L, .28, .06, { col: c[0], k: .8, b: 0 }); if (/grid|magma|forge|deep/.test(th)) K.quad('decal', 0, .42, o + s * .035, L, .14, D.hazard, { ry: s > 0 ? 0 : PI, k: .7 }); }
    const n = max(1, round(L / 4)); for (let i = 0; i <= n; i++) K.box('coat', -L / 2 + .12 + (L - .24) * i / n, H / 2, o, .2, H, .1, { col: c[0], b: 0 });
    if (H > 4) { if (/grid|magma|forge|deep/.test(th)) for (const [y, r, q] of [[H - .7, .13, c[2]], [H - 1.05, .08, 0x59707c], [H - 1.3, .06, 0x8a3a30]]) K.cyl('steel', 0, y, o + s * (r + .05), r, L, { axis: 'x', seg: 8, col: q }); K.box('neon', 0, H * (th === 'grid' ? .6 : .66), o + s * .045, L * .96, .04, .02, { col: th === 'arena' && R() < .5 ? 0x3ad0ff : S2 ? S2[1] : 0x2f86b8, k: S2 ? S2[2] : 1, b: 0 }); }
    if (!/coast|tower|nulla/.test(th)) for (let i = 0; i < L / 5; i++) { const p = (R() - .5) * (L - 1.4); if (R() < .5) K.quad('decal', p, H * .5, o + s * .003, 1, min(3, H * .7), D.streak, { ry: s > 0 ? 0 : PI }); else if (H > 3) { K.box('coat', p, 1.6, o + s * .07, .5, .7, .16, { col: 0x6b756c }); K.box('neon', p + .14, 1.8, o + s * .155, .06, .06, .01, { col: LAMP[R() * 3 | 0], k: 1.6, b: 0 }); K.cyl('steel', p, (H + 1.95) / 2, o + s * .06, .025, H - 1.95, { seg: 5 }); } }
  });
}
/** 天花板：橫樑、風管、電纜架 */
export function ceil(K, b, lv) {
  if (/tower|coast|nulla/.test(lv.level.theme)) { const w = b.x1 - b.x0, d = b.z1 - b.z0; K.cast = false; K.at((b.x0 + b.x1) / 2, b.y0, (b.z0 + b.z1) / 2); const n = max(1, round(d / 5)); for (let i = 0; i < n; i++) K.box('neon', 0, -.02, -d / 2 + (i + .5) * d / n, w * .92, .03, .08, { col: 0xfff0d8, k: 1.5, b: 0 }); K.cast = true; return; }
  const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, y = b.y0; K.cast = false; const n = max(1, round(w / 5)); for (let i = 0; i <= n; i++) { K.at(b.x0 + w * i / n, y, cz); K.box('coat', 0, -.16, 0, .24, .32, d, { col: 0x39424a, b: 0 }); }
  if (d > 12) for (const q of [-.28, .3]) { K.at(cx, y, cz + d * q); K.box('steel', 0, -.62, 0, w, .5, .8, { col: 0x7a848c }); for (let i = 0; i < w / 3; i++) K.box('steel', -w / 2 + 1 + i * 3, -.62, 0, .08, .56, .86, { col: 0x59636c, b: 0 }); }
  K.at(cx, y, cz + d * .06); K.box('steel', 0, -.42, 0, w, .05, .5, { col: LT, b: 0 }); for (let i = 0; i < 3; i++) K.cyl('plain', 0, -.36, -.16 + i * .16, .05, w, { axis: 'x', seg: 6, col: [DK, 0x7a2e2a, DK][i] }); K.cast = true;
}

/** 各主題額外的東西 */
export const DRESS = {
  grid(K, lv) {
    // 軌道：導引梁、枕座、月台警示線、兩端隧道口
    for (const x of [-1.6, 1.6]) { K.at(x, 0, 0); K.box('steel', 0, .12, 0, .5, .24, 80, { col: 0x7b858d, b: 0 }); K.box('neon', 0, .25, 0, .08, .02, 80, { col: 0x3aa8e0, k: 1.2, b: 0 }); } for (let i = 0; i < 40; i++) { K.at(0, 0, -39 + i * 2); K.box('coat', 0, .05, 0, 5, .1, .4, { col: 0x33393f, b: 0 }); }
    for (const x of [-4.7, 4.7]) { K.at(x, .02, 0); for (let i = 0; i < 20; i++) K.quad('decal', 0, 0, -38 + i * 4, 4, .5, D.hazard, { rx: -PI / 2, rz: PI / 2 }); } for (const s of [1, -1]) { K.at(0, 0, s * 39.6, s > 0 ? PI : 0); K.box('plain', 0, 2.4, 0, 7.6, 4.8, .04, { col: 0x020304, b: 0 }); K.box('coat', 0, 4.95, .1, 8.4, .4, .3, { col: YE }); both(q => K.box('coat', q * 4, 2.4, .1, .4, 4.8, .3, { col: YE })); }
    // 電弧柱：每道電弧兩端的電極
    for (const h of lv.level.hazards) if (h.kind === 'arc') { const X = h.x1 - h.x0 > h.z1 - h.z0, cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2; for (const s of [0, 1]) { K.at(X ? (s ? h.x1 : h.x0) : cx, 0, X ? cz : (s ? h.z1 : h.z0)); K.box('coat', 0, 1.8, 0, .5, 3.6, .5, { col: YE, k: .75 }); for (const y of [.8, 1.7, 2.7]) { K.ring('steel', 0, y, 0, .34, .05, { col: 0xc07a3a }); K.ring('neon', 0, y + .1, 0, .3, .02, { col: 0x8fe0ff, k: 1.6 }); } } K.at(cx, .02, cz); const L = X ? h.x1 - h.x0 : h.z1 - h.z0; for (let i = 0; i < L / 2; i++) { const p = -L / 2 + 1 + i * 2; K.quad('decal', X ? p : 0, 0, X ? 0 : p, 2, .9, D.hazard, { rx: -PI / 2, rz: X ? 0 : PI / 2 }); } }
    // 反應爐大廳的地面環與檢修走道標線、樓層地坪
    K.at(60, .02, 0); for (const r of [6.5, 11, 20]) K.geo('coat', new THREE.RingGeometry(r, r + .18, 64).rotateX(-PI / 2), 0, 0, 0, { col: YE }); K.at(91, .015, 0); K.box('panel', 0, 0, 0, 26, .02, 26, { col: 0xe8f0f4, b: 0 }); both(s => K.box('neon', 0, .02, s * 2.2, 26, .02, .06, { col: 0x9fe8ff, k: 1.4, b: 0 }));
    const R = rng(77); for (let i = 0; i < 60; i++) { K.at(-74 + R() * 150, .014, -24 + R() * 48); K.quad('decal', 0, 0, 0, 2 + R() * 3, 2 + R() * 3, D.stain, { rx: -PI / 2, rz: R() * 6 }); }
  },
};
Object.assign(PROPS, PROPS2); Object.assign(DRESS, DRESS2);
