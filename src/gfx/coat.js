// 掛著的外套：衣架與掛鉤、會垂皺的衣身（前襟敞開、看得到裡布）、有肘彎的袖子，三種款式
// ty 0 羊毛大衣（翻領、釦子）、1 鋪棉連帽外套（橫向車格、拉鍊、帽繩）、2 工作服（立領、反光條）
import * as THREE from 'three';
import { both } from './grid.js';
import { skin, quiet } from './coastmore.js';
import { at } from './coastplus.js';
const { PI, abs, max, min, round, sin, cos, pow, sign, acos } = Math, H2 = PI / 2, ZC = .100, EX = .85;
const pw = (v, e) => sign(v) * pow(abs(v), e), sm = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// [離領口多低, 半寬, 半厚]
const PROF = [[-.02, .058, .046], [0, .062, .050], [.02, .100, .052], [.045, .150, .054], [.07, .190, .058], [.10, .210, .064], [.16, .212, .074], [.40, .204, .074], [.62, .216, .078], [.90, .236, .082]];
const prof = d => { let i = 0; while (i < PROF.length - 2 && d > PROF[i + 1][0]) i++; const p = PROF[i], q = PROF[i + 1], t = max(0, min(1, (d - p[0]) / (q[0] - p[0]))); return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; };
const lerp = (L, x) => { let i = 0; while (i < L.length - 2 && x > L[i + 1][0]) i++; const p = L[i], q = L[i + 1], t = max(0, min(1, (x - p[0]) / (q[0] - p[0]))); return p[1] + (q[1] - p[1]) * t; };

/** 一塊布：貼圖座標沿著布面量長度，轉彎處紋路才不會糊掉；ring 時把接縫的法線接順 */
function sheet(K, m, R, o = {}) {
  if (o.ring) R = R.map(r => [...r, r[0]]); const w = R[0].length, g = skin(R, { flip: o.flip }), N = g.attributes.normal.array, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  if (o.ring) for (let i = 0; i < R.length; i++) { const a = i * w * 3, b = a + (w - 1) * 3, v = [0, 1, 2].map(k => N[a + k] + N[b + k]), l = Math.hypot(...v) || 1; v.forEach((q, k) => { N[a + k] = N[b + k] = q / l; }); }
  const B = K.bat(m), k0 = B.u.length, t = (K.M[K.alias?.[m]] || K.M[m]).tile || 1; K.geo(m, g, 0, 0, 0, { col: o.col, k: o.k });
  const M = R[R.length >> 1], c = w >> 1, U = [0], V = [0]; for (let j = 1; j < w; j++) U.push(U[j - 1] + D(M[j], M[j - 1])); for (let i = 1; i < R.length; i++) V.push(V[i - 1] + D(R[i][c], R[i - 1][c]));
  for (let i = 0, k = k0; i < R.length; i++) for (let j = 0; j < w; j++) { B.u[k++] = U[j] / t; B.u[k++] = V[i] / t; }
}
/** 每件外套的位置與朝向（給近照工具用） */
export const COATS = [];
export function hangCoat(K, x, y, z, col, { ty = 0, s = 1, peg = true, reach = 1 } = {}) {
  const hi = K.hi, len = [.88, .74, .70][ty], lin = [0x6a3430, 0x9a5a24, 0x30383c][ty], mat = ['wool', 'nylon', 'cloth'][ty], BF = .082;
  const N = hi ? 44 : 22, rows = [0, .01, .02, .032, .045, .058, .07, .085, .10, .12, .14], n = hi ? ty === 1 ? 36 : 16 : 9; for (let i = 1; i <= n; i++) rows.push(.14 + (len - .14) * i / n);
  // 前襟開口的半寬：上面是 V 領，中間扣住，下襬自然敞開
  const gap = d => ty === 0 ? lerp([[0, .046], [.10, .040], [.36, .004], [.50, .010], [.88, .046]], d) : lerp([[0, .034], [.05, .024], [ty === 1 ? .26 : .13, .002], [.5, .003], [.8, .012]], d);
  const baff = d => ty === 1 && d > .05 ? .013 * pow(abs(sin(PI * d / BF)), .55) - .004 : 0;
  const fold = (u, d) => { const g = sm(.12, len, d), c = sm(.05, .16, d); return (sin(u * 7 + s * 1.7 + d * 1.5) * .0060 + sin(u * 12 + s * 3.1 - d * 2.5) * .0030 + sin(u * 4 + s) * .0045) * (ty === 1 ? .5 : 1) * (g * 1.25 + .12) * c + sin((d * 34 + abs(cos(u)) * 9) + s) * .0016 * c * (1 - g) + baff(d); };
  /** 衣身表面：u 是繞身體的角度（PI/2 是正前方），d 是離領口的深度 */
  const S = (u, d, off = 0) => { const [a, q] = prof(d), f = fold(u, d) + off, cu = cos(u), su = sin(u); return [a * pw(cu, EX) + cu * f, -d - (d / len) * .010 * sin(u * 3 + s * 2), max(.007, ZC + q * pw(su, EX) + su * f)]; };
  const U = (X, d) => acos(max(-1, min(1, pw(X / prof(d)[0], 1 / EX)))); // 正面上某個 x 的角度
  const geo = (R, c, o = {}) => sheet(K, o.m || mat, R, { flip: o.flip, col: c, k: o.k });
  /** 貼著衣身的一片布（口袋、反光條、領片）：四邊收到衣身上，中間浮起 */
  const patch = (d0, d1, u0, u1, off, c, o = {}) => { const m = o.m || (hi ? 7 : 4), w = o.w || (hi ? 9 : 5), R = []; for (let i = 0; i <= m; i++) { const d = d0 + (d1 - d0) * i / m, a = u0(d), b = u1(d), r = []; for (let j = 0; j <= w; j++) { const e = (i === 0 || i === m || j === 0 || j === w) && !o.raw; r.push(S(a + (b - a) * j / w, d, e ? .001 : off)); } R.push(r); } quiet(K, () => geo(R, c, { k: o.k, m: o.mat })); };
  const px = X => d => U(X, d);
  const seam = (P, r = .0022, c = col, k = .55, m = mat) => quiet(K, () => K.tube(m, P, r, { n: hi ? round(P.length * 1.4) : P.length, col: c, k }));
  at(K, x, y, z, 0, () => {
    { const e = K.m.elements; COATS.push([ty, e[12], e[13], e[14], e[8], e[10]]); }
    // 牆上的掛鉤、衣架
    if (peg) { K.box('steel', 0, .075, .006, .034, .085, .012, { col: 0xb8c0c4, b: .005 }); K.cyl('steel', 0, .084, .062, .008, .112, { axis: 'z', seg: hi ? 12 : 6, col: 0xc4ccd0 }); K.ball('steel', 0, .088, .120, .013, { seg: hi ? 12 : 6, col: 0xc4ccd0 }); both(e => K.cyl('steel', 0, .075 + e * .030, .013, .005, .004, { axis: 'z', seg: 6, col: 0x6a7478 })); }
    K.tube('steel', [[0, -.02, ZC], [0, .030, ZC], [.010, .048, ZC], [.022, .066, ZC], [.018, .088, ZC], [0, .097, ZC], [-.018, .088, ZC], [-.022, .072, ZC]], .0028, { n: hi ? 28 : 12, col: 0xd0d6d8 });
    K.tube('wood', [[-.165, -.078, ZC], [-.09, -.045, ZC], [0, -.016, ZC], [.09, -.045, ZC], [.165, -.078, ZC]], .013, { n: 14, col: 0xc08a50 });
    // 衣身外層與裡布
    const ring = (off, k = 1) => rows.filter((_, i) => i % k === 0 || i === rows.length - 1).map(d => { const g = H2 - U(gap(d), d); return Array.from({ length: N + 1 }, (_, j) => S(H2 + g + (2 * PI - 2 * g) * j / N, d, off)); });
    const O = ring(0); geo(O, col, { flip: true }); quiet(K, () => geo(ring(-.007, hi && ty !== 1 ? 2 : 1), lin, { m: 'cloth' })); const hem = O[O.length - 1];
    seam(hem.filter((_, j) => j % 2 === 0).map(p => [p[0], p[1] - .001, p[2]]), .0045, col, .85);
    // 門襟與下襬的車線
    both(e => { const E = d => S(H2 - e * (H2 - U(gap(d), d)), d, -.002), P = rows.filter((_, i) => i % 2 === 0 || i === rows.length - 1).map(E); seam(P, .0048, col, .85); });
    quiet(K, () => { seam(Array.from({ length: hi ? 40 : 14 }, (_, j, L = hi ? 39 : 13) => S(H2 + .20 + (2 * PI - .40) * j / L, len - .030, .0008)), .0014); both(e => { seam(Array.from({ length: 14 }, (_, i) => S(e > 0 ? .10 : PI - .10, .16 + (len - .18) * i / 13, .0006)), .0016); }); });
    // 領口內側的織標
    K.box(mat, 0, -.034, ZC - .036, .046, .022, .003, { col: 0xe8e0cc, b: 0, rx: -.1 });
    // 袖子：從肩線出來，肘部微彎往前，袖口露出裡布
    both(e => {
      const C = new THREE.CatmullRomCurve3([[.150, -.098, 0], [.190, -.116, 0], [.222, -.160, .001], [.240, -.245, .003], [.250, -.360, .006], [.246, -.470, .018], [.236, -.580, .034], [.228, -.660, .044]].map(p => new THREE.Vector3(e * (p[0] * (p[0] > .2 ? reach : 1)), p[1], ZC + p[2]))), M = hi ? ty === 1 ? 36 : 26 : 12, W = hi ? 16 : 10, Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(), Y = new THREE.Vector3();
      const ringAt = (t, off, kk = 1) => { const p = C.getPointAt(min(1, t)), T = C.getTangentAt(min(1, t)); X.crossVectors(Z, T).normalize(); Y.crossVectors(T, X).normalize(); const rx = lerp([[0, .020], [.05, .030], [.13, .040], [.3, .044], [.7, .041], [1, .038]], t), rz = lerp([[0, .034], [.05, .046], [.13, .056], [.3, .060], [.7, .053], [1, .048]], t), el = Math.exp(-pow((t - .60) / .13, 2)), cu = sm(.78, .93, t) * (1 - sm(.94, .97, t)); return Array.from({ length: W }, (_, j) => { const q = j / W * 2 * PI, wr = ty === 1 ? .010 * pow(abs(sin(PI * t * .64 / BF)), .55) - .003 : (el * .0048 + cu * .0036) * sin(t * 82 + 2.2 * sin(q + s) + e) + .0028 * sin(q * 5 + s * 2 + t * 4) * sm(.1, .5, t), r = off + wr, a = cos(q) * (rx * kk + r), b = sin(q) * (rz * kk + r); return [p.x + X.x * a + Y.x * b, p.y + X.y * a + Y.y * b, p.z + X.z * a + Y.z * b]; }); };
      const L = Array.from({ length: M + 1 }, (_, i) => ringAt(i / M, 0)); sheet(K, mat, L, { ring: true, flip: true, col });
      const cap = [ringAt(.90, .0035), ringAt(.905, .0052), ringAt(.95, .0052), ringAt(.995, .0052), ringAt(1, .003), ringAt(1, -.006), ringAt(.93, -.010)]; sheet(K, mat, cap.slice(0, 5), { ring: true, flip: true, col, k: ty === 2 ? .7 : .88 }); sheet(K, 'cloth', [...cap.slice(4), ringAt(.92, -.03, .4)], { ring: true, flip: true, col: lin, k: .8 });
      const arm = ringAt(round(M * .13) / M, -.0010); quiet(K, () => seam([...arm, arm[0]], .0020, col, .72));
      if (ty === 0) for (let i = 0; i < 3; i++) { const p = C.getPointAt(.915 + i * .03); K.ball('plain', p.x + e * .030, p.y, p.z + .040, .0065, { seg: 8, col: 0x2a1c14 }); }
      if (ty === 2) for (const t of [.44, .72]) { sheet(K, mat, [ringAt(t, .001), ringAt(t + .004, .0034), ringAt(t + .066, .0034), ringAt(t + .07, .001)], { ring: true, flip: true, col: 0xe4e8e4, k: 1.15 }); }
    });
    // 領子
    const J = hi ? 34 : 14, col3 = (prf, g0) => prf.map(([a, h, q, f = 0]) => Array.from({ length: J + 1 }, (_, j) => { const g = g0 + f, u = H2 + g + (2 * PI - 2 * g) * j / J, w = sin(u * 6 + s) * .002 * (ty === 1 ? 2.2 : 1), fr = pow(max(0, sin(u)), 1.8); return [cos(u) * (a + w), h - fr * (ty === 1 ? .022 : .030), max(.010, ZC + sin(u) * (q + w))]; }));
    if (ty === 0) { // 翻領：後面立起再翻下，前面接領片
      geo(col3([[.056, -.024, .044], [.054, .016, .046], [.058, .027, .050], [.066, .026, .058], [.080, .004, .070], [.096, -.026, .080]], .62), col, { k: 1.06 });
      both(e => { const lw = d => lerp([[.02, .040], [.10, .082], [.104, .066], [.20, .052], [.36, .002]], d), a = d => gap(d) - .002, F = X => d => e > 0 ? U(X(d), d) : PI - U(X(d), d); patch(.030, .355, F(a), F(d => a(d) + lw(d)), .009, col, { m: hi ? 20 : 8, w: 6, k: 1.10 }); quiet(K, () => seam(Array.from({ length: 12 }, (_, i) => { const d = .045 + i * .026; return S(F(k => a(k) + lw(k) - .007)(d), d, .0065); }), .0013)); });
      for (let i = 0; i < 3; i++) both(e => { const d = .39 + i * .105, p = S(U(e > 0 ? gap(d) + .020 : -gap(d) - .020, d), d, .003); if (e > 0) { K.cyl('plain', ...p, .0125, .006, { axis: 'z', seg: hi ? 14 : 8, col: 0x2a1c14 }); K.ring('plain', p[0], p[1], p[2] + .003, .0105, .0022, { rx: 0, col: 0x3a281c }); } else K.box(mat, ...p, .024, .0035, .003, { col, k: .45, b: 0 }); });
      both(e => patch(.520, .575, px(e * .075), px(e * .175), .007, col, { k: .92 })); patch(.225, .245, px(.085), px(.150), .006, col, { k: .90 }); K.box(mat, ...S(U(.118, .218), .218, .004), .046, .020, .003, { col: 0xd8d4c8, b: 0, rz: -.05 });
    } else if (ty === 1) { // 帽子塌在領口上，帽繩垂在前面
      geo(col3([[.056, -.030, .046], [.052, .020, .046], [.058, .050, .056], [.076, .058, .070], [.098, .040, .086], [.106, .006, .092], [.096, -.034, .086], [.084, -.052, .078]], .42), col, { k: 1.05 }); geo(col3([[.055, -.028, .045], [.050, .020, .044], [.056, .048, .054]], .42), lin, { flip: true });
      both(e => { const X = e * .046, z = ZC + .078; K.tube('plain', [[X * .8, -.030, z - .008], [X, -.060, z + .008], [X * 1.05, -.14, z + .016], [X * .95, -.215 - e * .015, z + .017]], .0028, { n: 12, col: 0xe0dccc }); K.cyl('plain', X * .95, -.222 - e * .015, z + .017, .0052, .022, { seg: 8, col: 0x15181a }); K.ring('steel', X * .8, -.034, z - .003, .006, .002, { rx: 0, col: 0xb0a080 }); });
      both(e => { patch(.455, .625, px(e * .060), px(e * .172), .012, col, { k: .94 }); const p = Array.from({ length: 6 }, (_, i) => S(U(e * (.066 + i * .020), .472), .472, .0135)); seam(p, .0030, 0x15181a, 1, 'plain'); K.box('steel', p[0][0], p[0][1] - .010, p[0][2] + .004, .006, .020, .003, { col: LTT, b: .001 }); });
    } else { // 立領工作服
      geo(col3([[.060, -.028, .048], [.064, .010, .052], [.067, .034, .056], [.062, .038, .052], [.058, .010, .048], [.056, -.020, .046]], .40), col, { k: .78 });
      for (const d of [.33, .52]) patch(d, d + .046, k => H2 + (H2 - U(gap(k) + .012, k)), k => H2 + 2 * PI - (H2 - U(gap(k) + .012, k)), .0032, 0xe4e8e4, { m: 3, w: hi ? 54 : 20, k: 1.15 });
      both(e => { patch(.17, .30, px(e * .050), px(e * .140), .007, col, { k: .92 }); patch(.165, .200, px(e * .046), px(e * .144), .011, col, { k: .82 }); K.cyl('steel', ...S(U(e * .095, .19), .19, .012), .006, .004, { axis: 'z', seg: 8, col: LTT }); patch(.585, .665, px(e * .055), px(e * .165), .007, col, { k: .92 }); });
    }
    // 拉鍊：兩排鍊齒、布帶、拉頭
    if (ty) { const d0 = ty === 1 ? .26 : .13; both(e => { seam(Array.from({ length: hi ? 26 : 10 }, (_, i, L = hi ? 25 : 9) => { const d = .03 + (len - .05) * i / L; return S(U(e * (gap(d) + .001), d), d, .004); }), .0032, 0x9aa0a0, 1, 'steel'); }); if (hi) quiet(K, () => { for (let i = 0; i < 40; i++) { const d = d0 + (len - .04 - d0) * i / 39, p = S(H2, d, .0065); K.box('steel', p[0], p[1], p[2], .009, .0035, .003, { col: 0xc8cccc, b: 0 }); } }); const p = S(H2, d0, .008); K.box('steel', ...p, .014, .018, .007, { col: LTT, b: .002 }); K.box('steel', p[0], p[1] - .022, p[2] + .002, .007, .028, .003, { col: LTT, b: .001 }); }
  });
}
const LTT = 0xc4ccd0;
