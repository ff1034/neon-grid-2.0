// 槍的配件：穩定器、快拆彈匣、擴充彈匣、消音器。座標和槍一樣（握把頂端為原點，槍口朝 -z，單位公尺）
import * as THREE from 'three';
import { Kit } from './kit.js';

/** 每把槍接配件的位置。muz: [高, 接上去的 z, 半徑, 邊數]；mag: [高, z, 寬, 長, 傾角]；tube: 管狀彈倉 [高, z, 半徑] */
export const MOUNT = [
  { muz: [.024, -.428, .0215, 40], mag: [-.156, .178, .031, .066, -.07] },
  { muz: [.043, -.352, .044, 8], tube: [0, -.333, .0165] },
  { muz: [.026, -.812, .036, 8], mag: [-.092, -.095, .035, .070, .035] },
  { muz: [.026, -.279, .0225, 40], mag: [-.190, -.128, .030, .058, .157] },
  { muz: [.0295, -.624, .043, 8], mag: [-.145, -.150, .072, .094, 0], x: -.006 },
  { muz: [.036, -.366, .0405, 40], drum: [.036, -.096] }];

let M = null;
/** 細小的刮痕與霧面：讓金屬不會像塑膠 */
function mats() {
  if (M) return M; const S = 256, mk = (f, srgb) => { const c = document.createElement('canvas'); c.width = c.height = S; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }, R = Math.random;
  const rough = mk(g => { g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, S, S); for (let i = 0; i < 5200; i++) { const v = 130 + R() * 120 | 0; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.fillRect(R() * S, R() * S, 1 + R() * 2, 1 + R() * 2); } for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(70,70,70,${.2 + R() * .4})`; g.lineWidth = .6; const x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 60, y + (R() - .5) * 14); g.stroke(); } });
  const col = mk(g => { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, S, S); for (let i = 0; i < 2600; i++) { const v = 190 + R() * 65 | 0; g.fillStyle = `rgba(${v},${v},${v},.4)`; g.fillRect(R() * S, R() * S, 1 + R() * 3, 1 + R() * 2); } for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(255,255,255,${.25 + R() * .4})`; g.lineWidth = .7; const x = R() * S, y = R() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 40, y + (R() - .5) * 10); g.stroke(); } }, true);
  const std = (r, m, e = 1.35) => ({ mat: new THREE.MeshStandardMaterial({ map: col, roughnessMap: rough, roughness: r, metalness: m, vertexColors: true, envMapIntensity: e }), tile: .12 });
  const label = mk(g => { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 40px "Noto Sans TC","Microsoft JhengHei",sans-serif'; [['SILENT-12', 34], ['STEADY-30', 98], ['EXT +35%', 162], ['QUICK', 226]].forEach(([t, y]) => g.fillText(t, S / 2, y, 236)); });
  return M = { steel: std(.62, .9), dark: std(.78, .55), poly: std(1, 0, .9), acc: std(.7, .25), bore: { mat: new THREE.MeshBasicMaterial({ color: 0x020203 }), tile: 1 }, ink: { mat: new THREE.MeshStandardMaterial({ alphaMap: label, transparent: true, color: 0xc8ccd0, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }), tile: 1 }, neon: { mat: new THREE.MeshBasicMaterial({ vertexColors: true }), tile: 1 } };
}
const INK = { sup: 0, comp: 1, ext: 2, quick: 3 }, DK = 0x17191d, ST = 0x4a4e55, BL = 0x0c0d0f;
/** 沿槍管方向的車削件；pts: [半徑, z]，z 往槍口為負 */
const turn = (K, mat, pts, y, n, o) => K.geo(mat, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], -p[1])), n).rotateX(-Math.PI / 2).rotateZ(n < 12 ? Math.PI / n : 0).toNonIndexed(), 0, y, 0, o);
/** 硬邊：每個轉折各自重複一點，光影才乾淨 */
const hard = P => P.flatMap((p, i) => i && i < P.length - 1 ? [p, p] : [p]);
const lathe = (K, mat, P, y, n, col) => { for (let i = 0; i < P.length - 1; i++) turn(K, mat, [P[i], P[i + 1]], y, n, { col }); };
const ring = (K, mat, R, r, y, z, col, n = 40) => K.geo(mat, new THREE.TorusGeometry(R, r, 8, n).rotateZ(n < 12 ? Math.PI / n : 0), 0, y, z, { col });
const ink = (K, id, x, y, z, w, h, ry) => K.quad('ink', x, y, z, w, h, [0, 1 - (INK[id] * 64 + 62) / 256, 1, 1 - (INK[id] * 64 + 6) / 256], { ry });

const MAKE = {
  // 消音器：後端滾花鎖環、主筒、前端蓋與暗孔
  sup(K, G, c) {
    const [y, z0, r, n] = G.muz, L = n < 12 ? .150 : .165, f = z0 - L, a = Math.cos(Math.PI / n);
    lathe(K, 'steel', [[r * .80, z0 + .004], [r * .96, z0], [r * .96, z0 - .026], [r * .86, z0 - .028]], y, n, ST);
    if (n > 12) for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2; K.box('steel', Math.cos(t) * r * .965, y + Math.sin(t) * r * .965, z0 - .013, .0022, .0026, .020, { rz: t, b: .0006, col: 0x5a5f66 }); }
    lathe(K, 'dark', [[r * .86, z0 - .028], [r * .86, z0 - .032], [r, z0 - .035], [r, f + .026], [r * .93, f + .023], [r * .93, f + .019], [r, f + .016], [r, f + .004], [r * .92, f], [r * .42, f]], y, n, DK);
    lathe(K, 'bore', [[r * .42, f], [r * .40, f + .03], [0, f + .03]], y, n);
    // 散熱溝與識別環
    for (let i = 0; i < 4; i++) ring(K, 'dark', r * a * 1.0, .0010, y, f + .040 + i * .0065, BL, n); ring(K, 'acc', r * (n < 12 ? 1 : .965), .0021, y, f + .021, c, n);
    for (const s of [1, -1]) ink(K, 'sup', s * (r * a + .0004), y, z0 - .070, .056, .013, s * Math.PI / 2);
    for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; K.geo('steel', new THREE.CylinderGeometry(.0018, .0018, .0016, 6).rotateX(Math.PI / 2), Math.cos(t) * r * .68, y + Math.sin(t) * r * .68, f - .0004, { col: 0x6a6f76 }); }
  },
  // 穩定器：前後兩節的排氣口，上方與兩側都有開槽，下面掛一塊配重
  comp(K, G, c) {
    const [y, z0, r, n] = G.muz, L = .072, f = z0 - L, a = Math.cos(Math.PI / n);
    lathe(K, 'steel', [[r * .80, z0 + .004], [r * .96, z0], [r * .96, z0 - .012], [r * .84, z0 - .014], [r * .84, z0 - .018], [r * 1.02, z0 - .021], [r * 1.02, z0 - .040], [r * .84, z0 - .043], [r * .84, z0 - .047], [r * 1.02, z0 - .050], [r * 1.02, f + .003], [r * .94, f], [r * .45, f]], y, n, ST);
    lathe(K, 'bore', [[r * .45, f], [r * .43, f + .02], [0, f + .02]], y, n);
    for (const z of [z0 - .0305, z0 - .0600]) { for (const s of [1, -1]) { K.box('bore', s * r * a * .99, y, z, .0024, r * (n < 12 ? .70 : .95), .0085, { rx: n < 12 ? 0 : .35, b: 0 }); if (n > 12) K.box('steel', s * r * a * 1.03, y + r * .60, z, .0030, .0026, .0120, { b: .0006, col: 0x6a6f76 }); } for (const s of [-1, 0, 1]) K.box('bore', s * r * .36, y + r * a * .985 - Math.abs(s) * r * (n < 12 ? 0 : .07), z, r * .22, .0024, .0085, { rz: n < 12 ? 0 : -s * .37, b: 0 }); }
    ring(K, 'acc', r * .86, .0022, y, z0 - .045, c, n); ring(K, 'acc', r * .86, .0022, y, z0 - .016, c, n);
    K.box('dark', 0, y - r - .0045, z0 - .036, r * .95, .013, .046, { b: .003, col: DK }); K.box('acc', 0, y - r - .0115, z0 - .036, r * .60, .003, .034, { b: .001, col: c }); for (const s of [1, -1]) { K.geo('steel', new THREE.CylinderGeometry(.0026, .0026, r * 1.02, 6).rotateZ(Math.PI / 2), 0, y - r - .0045, z0 - .036 + s * .015, { col: 0x7a7f86 }); }
    for (const s of [1, -1]) ink(K, 'comp', s * (r * .96 * a + .0005), y - r * .1, z0 - .006, .001, .001, s * Math.PI / 2);
  },
  // 快拆彈匣：底部的拉環與包覆套，伸手一勾就能抽出來
  quick(K, G, c) {
    if (G.drum) { const [y, z] = G.drum; lathe(K, 'steel', [[.030, z + .056], [.0495, z + .054], [.0505, z + .050], [.0505, z + .040], [.0465, z + .037]], y, 40, ST); for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; K.box('steel', Math.cos(t) * .0507, y + Math.sin(t) * .0507, z + .045, .0032, .0045, .0085, { rz: t, b: .0008, col: 0x5a5f66 }); } ring(K, 'acc', .0470, .0022, y, z + .034, c);
      // 退殼桿與撥片：一撥就整排退出
      for (const s of [1, -1]) { K.box('dark', s * .0555, y - .004, z + .012, .0060, .016, .076, { b: .002, col: DK }); K.box('acc', s * .0590, y - .004, z - .018, .0040, .012, .020, { b: .0015, col: c }); K.geo('steel', new THREE.CylinderGeometry(.0050, .0050, .010, 14).rotateZ(Math.PI / 2), s * .0560, y - .004, z + .044, { col: 0x7a7f86 }); ink(K, 'quick', s * .0588, y - .004, z + .016, .034, .0090, s * Math.PI / 2); } K.box('dark', 0, y - .0545, z + .044, .030, .012, .012, { b: .003, col: DK }); K.box('acc', 0, y - .0600, z + .046, .024, .004, .016, { b: .0012, col: c }); return; }
    if (G.tube) { const [y, z, r] = G.tube; lathe(K, 'steel', [[r * .9, z + .002], [r * 1.12, z], [r * 1.12, z - .014], [r * .95, z - .017], [0, z - .017]], y, 32, ST); ring(K, 'acc', r * 1.13, .0020, y, z - .007, c); K.geo('poly', new THREE.TorusGeometry(.012, .0028, 8, 22, Math.PI).rotateZ(Math.PI).rotateX(-.35), 0, y - r * .75, z - .012, { col: c }); K.box('dark', 0, y - r * .55, z - .016, .030, .008, .006, { b: .0015, col: DK });
      // 右側的六發快速彈片
      K.box('dark', .0335, .030, .055, .0045, .040, .098, { b: .0015, col: DK }); for (let i = 0; i < 6; i++) { K.geo('acc', new THREE.CylinderGeometry(.0065, .0065, .034, 14), .0405, .029, .014 + i * .0158, { col: c }); K.geo('steel', new THREE.CylinderGeometry(.0068, .0068, .008, 14), .0405, .0155, .014 + i * .0158, { col: 0xb08a48 }); } K.box('poly', .0415, .036, .0535, .0145, .005, .098, { b: .001, col: BL }); return; }
    const [y, z, w, l, t] = G.mag, at = (f) => { const g = new THREE.Matrix4().makeRotationX(t).setPosition(0, y, z), m = K.m.clone(); K.m.multiply(g); f(); K.m.copy(m); };
    at(() => { K.box('poly', 0, .017, 0, w + .003, .026, l * .93, { b: .003, col: BL }); for (let i = 0; i < 4; i++) for (const s of [1, -1]) K.box('poly', s * (w / 2 + .002), .009 + i * .0055, 0, .0022, .0022, l * .72, { b: .0006, col: 0x1c1e22 }); K.box('dark', 0, -.001, 0, w + .005, .009, l * 1.02, { b: .002, col: DK });
      K.geo('poly', new THREE.TorusGeometry(l * .26, .0036, 8, 26, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), 0, -.004, 0, { col: c }); for (const s of [1, -1]) K.geo('steel', new THREE.CylinderGeometry(.005, .005, .006, 14), 0, -.005, s * l * .26, { col: 0x6a6f76 }); for (const s of [1, -1]) ink(K, 'quick', s * (w / 2 + .0027), -.001, 0, l * .72, .0080, s * Math.PI / 2); });
  },
  // 擴充彈匣：往下加一截，有看得到存量的窗
  ext(K, G, c) {
    if (G.drum) { const [y, z] = G.drum; for (const s of [1, -1]) { K.geo('dark', new THREE.CylinderGeometry(.0215, .0215, .082, 28).rotateX(Math.PI / 2), s * .0590, y - .004, z, { col: DK }); K.geo('steel', new THREE.CylinderGeometry(.0228, .0228, .010, 28).rotateX(Math.PI / 2), s * .0590, y - .004, z + .038, { col: ST }); K.geo('steel', new THREE.CylinderGeometry(.0228, .0228, .010, 28).rotateX(Math.PI / 2), s * .0590, y - .004, z - .038, { col: ST }); K.geo('acc', new THREE.TorusGeometry(.0216, .0018, 8, 32), s * .0590, y - .004, z + .027, { col: c }); K.geo('steel', new THREE.CylinderGeometry(.0100, .0110, .008, 18).rotateX(Math.PI / 2), s * .0590, y - .004, z + .046, { col: 0x6a6f76 }); K.box('neon', s * .0802, y - .004, z - .006, .0016, .006, .036, { b: 0, col: c, k: 2.4 }); ink(K, 'ext', s * .0800, y + .0065, z - .006, .036, .0085, s * Math.PI / 2); for (const h of [-.022, .022]) K.box('dark', s * .0420, y - .004, z + h, .012, .030, .010, { b: .002, col: 0x24272c }); } return; }
    if (G.tube) { const [y, z, r] = G.tube, e = z - .072; lathe(K, 'steel', [[r * .9, z + .002], [r * 1.16, z], [r * 1.16, z - .012], [r, z - .014], [r, e + .012], [r * 1.10, e + .010], [r * 1.10, e], [r * .85, e - .004], [0, e - .004]], y, 32, ST); ring(K, 'acc', r * 1.02, .0022, y, e + .016, c); for (let i = 0; i < 3; i++) K.box('neon', 0, y - r * .985, z - .024 - i * .011, .006, .0016, .006, { b: 0, col: c, k: 2.6 }); K.box('dark', 0, y + r * .92, z - .026, .012, .016, .012, { b: .002, col: DK }); for (const s of [1, -1]) ink(K, 'ext', s * (r + .0006), y, z - .036, .036, .0095, s * Math.PI / 2); return; }
    const [y, z, w, l, t] = G.mag, H = .052, g = new THREE.Matrix4().makeRotationX(t).setPosition(0, y, z), m = K.m.clone(); K.m.multiply(g);
    K.box('dark', 0, .006, 0, w + .005, .012, l * 1.03, { b: .002, col: DK }); K.box('poly', 0, -H / 2, 0, w - .001, H, l * .93, { b: .004, col: 0x121316 }); for (const s of [1, -1]) { for (let i = 0; i < 3; i++) K.box('poly', s * (w / 2 - .0002), -H / 2, -l * .30 + i * l * .16, .0022, H * .74, .0042, { b: .0008, col: 0x1d2024 }); K.box('bore', s * (w / 2 - .0002), -H / 2, l * .27, .0020, H * .76, .0105, { b: 0 }); for (let i = 0; i < 5; i++) K.box('neon', s * (w / 2 + .0004), -H * .19 - i * H * .155, l * .27, .0020, H * .095, .0066, { b: 0, col: c, k: 2.6 }); }
    K.box('acc', 0, -H - .004, 0, w + .005, .010, l * 1.02, { b: .003, col: c }); K.box('dark', 0, -H - .0105, 0, w * .7, .005, l * .8, { b: .0015, col: DK }); for (const s of [1, -1]) { K.geo('steel', new THREE.CylinderGeometry(.0028, .0028, w + .0072, 6).rotateZ(Math.PI / 2), 0, .006, s * l * .36, { col: 0x7a7f86 }); ink(K, 'ext', s * (w / 2 + .0027), -H - .004, 0, l * .80, .0088, s * Math.PI / 2); } K.m.copy(m);
  },
};
/** 某把槍的某個配件；沒有就回傳 null。color 是這把槍的識別色 */
export function modModel(wi, id, color) {
  if (!MAKE[id] || !MOUNT[wi]) return null; const g = new THREE.Group(), K = new Kit(mats(), true, []); K.flat = true; K.cast = false; K.at(0, 0, 0); if (MOUNT[wi].x && !/sup|comp/.test(id)) K.at(MOUNT[wi].x, 0, 0); MAKE[id](K, MOUNT[wi], new THREE.Color(color).multiplyScalar(.42).lerp(new THREE.Color(0x24282e), .30).getHex()); K.build(g); g.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); return g;
}
