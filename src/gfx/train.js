// 磁浮列車：流線車頭、車窗、車門、轉向架。原點在軌道中央，車頭朝 +z；全長 60 公尺
import * as THREE from 'three';
const PI = Math.PI;
/** 車身斷面：從左下繞到右下。w、h 為縮放，y 以地面為 0 */
const SEC = [[-1.35, -.12], [-1.66, .1], [-1.7, .7], [-1.7, 1.1], [-1.7, 1.26], [-1.7, 1.62], [-1.7, 2.75], [-1.58, 3.2], [-1.22, 3.52], [-.6, 3.68], [0, 3.72]]; const RING = [...SEC, ...SEC.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
/** a0–a1 只取斷面的一段，grow 為外擴倍率（貼在車身外的飾條、擋風玻璃） */
function loft(zs, f, a0 = 0, a1 = RING.length - 1, grow = 1) { const P = [], I = [], S = RING.slice(a0, a1 + 1), n = S.length; for (const z of zs) { const [sx, sy, y0] = f(z); for (const [x, y] of S) P.push(x * sx * grow, y0 + (y - y0) * sy * grow, z); } for (let k = 0; k < zs.length - 1; k++) for (let i = 0; i < n - 1; i++) { const a = k * n + i, b = a + 1, c = a + n, d = c + 1; I.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
/** part、bx、cy 由 mech.js 提供；回傳 [一般零件, 發光零件] */
export function trainParts(part, bx, cy) {
  const P = [], Q = [], WH = 0xdfe6ea, DK = 0x15181c, BL = 0x1668a8;
  for (let i = 0; i < 4; i++) {
    const z = -22.5 + i * 13.6, L = 13.1, last = i === 3, tail = i === 0; P.push(part(loft([z - L / 2, z - L / 2 + .25, z + L / 2 - .25, z + L / 2], q => Math.abs(q - z) > L / 2 - .1 ? [.95, .97, 1.6] : [1, 1, 1.6]), 0, 0, 0, WH)); P.push(part(bx(2.7, 2.9, .7), 0, 1.75, z - L / 2 - .25, DK));
    for (const s of [1, -1]) {
      P.push(part(bx(.03, .92, L - .9), s * 1.7, 2.12, z, DK), part(bx(.04, .16, L - .3), s * 1.705, 1.18, z, BL), part(bx(.035, .05, L - .3), s * 1.705, 1.04, z, 0xc9a03a), part(bx(.12, .5, L - .5), s * 1.64, .22, z, 0x343c43)); for (let k = 0; k < 6; k++) P.push(part(bx(.05, .34, 1.4), s * 1.7, .24, z - 5 + k * 2, DK));
      for (const d of [-3.6, 3.6]) { P.push(part(bx(.05, 2.25, 1.5), s * 1.705, 1.6, z + d, 0xb9c3ca), part(bx(.06, 2.25, .03), s * 1.71, 1.6, z + d, DK), part(bx(.055, .8, .5), s * 1.712, 2.05, z + d - .36, DK), part(bx(.055, .8, .5), s * 1.712, 2.05, z + d + .36, DK)); Q.push(part(bx(.02, .06, 1.3), s * 1.725, 2.86, z + d, 0x7fe0ff)); }
      for (const w of [-5.6, -1.9, -.63, .63, 1.9, 5.6]) Q.push(part(bx(.02, .66, 1.02), s * 1.716, 2.14, z + w, 0xffffff));
      for (const [w, h, x] of [[-5.6, .3, .2], [-1.9, .42, -.1], [.63, .36, .25], [5.6, .4, 0]]) P.push(part(cy(.2, .02, 14).scale(1, 1, 1.15), s * 1.729, 1.78 + h * .28, z + w + x, 0x1a1512, 0, 0, PI / 2), part(cy(.1, .02, 12), s * 1.729, 1.98 + h * .28, z + w + x, 0x1a1512, 0, 0, PI / 2));   // 乘客剪影
    }
    P.push(part(bx(1.5, .22, 4.4), 0, 3.78, z, 0x8b959c), part(bx(1.2, .12, 3.8), 0, 3.92, z, DK)); for (let k = 0; k < 7; k++) P.push(part(bx(1.1, .05, .1), 0, 3.99, z - 1.5 + k * .5, 0x59646b)); for (const b of [-4.4, 4.4]) for (const s of [1, -1]) P.push(part(bx(.7, .34, 2.6), s * 1.5, -.02, z + b, 0x343c43));
    if (last || tail) { const d = last ? 1 : -1, z0 = z + d * L / 2, N = 5.2, f = q => { const t = Math.min(1, Math.abs(q - z0) / N), k = Math.sqrt(Math.max(0, 1 - t ** 2.2)); return [.34 + .66 * k ** .7, .16 + .84 * k, .35]; }, zs = [0, .1, .22, .36, .5, .64, .76, .86, .94, 1].map(t => z0 + d * N * t); if (d < 0) zs.reverse(); P.push(part(loft(zs, f), 0, 0, 0, WH));
      const strip = (t0, t1, a, b, c, E = P, k = 1.006) => { const q = Array.from({ length: 11 }, (_, i) => z0 + d * N * (t0 + (t1 - t0) * i / 10)); if (d < 0) q.reverse(); E.push(part(loft(q, f, a, b, k), 0, 0, 0, c)); };
      strip(.3, .8, 7, 13, DK, P, 1.008); for (const [a, b] of [[3, 4], [16, 17]]) strip(0, .9, a, b, BL); for (const [a, b] of [[0, 2], [18, 20]]) strip(0, .97, a, b, 0x343c43);
      for (const [a, b] of [[4, 5], [15, 16]]) { strip(.66, .97, a, b, DK, P, 1.008); strip(.74, .93, a, b, last ? 0xffffff : 0xff2010, Q, 1.014); } P.push(part(bx(1.14, .62, .1), 0, .58, z0 + d * N * .99, DK), part(bx(.34, .2, .3), 0, .5, z0 + d * N * 1.01, 0x59646b)); }
  }
  return [P, Q];
}
