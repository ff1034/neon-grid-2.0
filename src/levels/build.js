// 建關工具：方塊、牆（可開門）、坡道、箱子。每章各拿一份，互不影響
export const E = -Math.PI / 2, W = Math.PI / 2, N = 0, S = Math.PI;   // 面向東、西、北、南
export function maker() {
  const boxes = [], ramps = [];
  const B = (x0, z0, x1, z1, y0, y1, m = 'concrete', o = {}) => { boxes.push({ x0, x1, z0, z1, y0, y1, m, ...o }); };
  /** axis 'x'：牆沿 x 方向；gaps: [[起, 迄, 門高, 門檻高]] */
  const wall = (axis, at, from, to, y1, gaps = [], m = 'concrete', o = {}) => { const t = o.t || .5, y0 = o.y0 || 0; let p = from; const put = (a, b, lo, hi) => { if (b - a > .01 && hi - lo > .01) axis === 'x' ? B(a, at - t / 2, b, at + t / 2, lo, hi, m, { wall: true, ...o }) : B(at - t / 2, a, at + t / 2, b, lo, hi, m, { wall: true, ...o }); }; for (const [a, b, h, s] of gaps) { put(p, a, y0, y1); put(a, b, y0 + h, y1); if (s) put(a, b, y0, y0 + s); p = b; } put(p, to, y0, y1); };
  const ramp = (x0, z0, x1, z1, y0, y1, dir, m = 'metal') => ramps.push({ x0, x1, z0, z1, y0, y1, dir, m });
  const crate = (x, z, s = 1.2, y = 0, m = 'crate') => B(x - s / 2, z - s / 2, x + s / 2, z + s / 2, y, y + s, m);
  const barrier = (x, z, w, d, y = 0) => B(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y, y + 1.05, 'concrete', { trim: true });
  const deck = (x0, z0, x1, z1, y, m = 'metal') => B(x0, z0, x1, z1, y - .25, y, m, { deck: true });
  const rail = (x0, z0, x1, z1, y) => B(x0, z0, x1, z1, y, y + 1.05, 'rail');
  const ceil = (x0, z0, x1, z1, y, o = {}) => B(x0, z0, x1, z1, y, y + .4, 'concrete', { ceil: true, ...o });
  /** f：場景零件名稱，外觀在 gfx/themes.js */
  const prop = (f, x, z, w, d, h, o = {}) => { const y = o.y || 0; B(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y, y + h, o.m || 'coat', { f, ...o }); };
  return { boxes, ramps, B, wall, ramp, crate, barrier, deck, rail, ceil, prop };
}
