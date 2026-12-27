// 地形與移動：方塊＋斜坡。沒有任何畫面程式碼，瀏覽器（單人）和伺服器（多人）跑同一份。
// 座標：公尺，y 向上；yaw = 0 面向 -z，前方 = (-sin yaw, -cos yaw)
export const P = { radius: .35, height: 1.8, eye: 1.62, step: .5, mantle: 1.35, grav: 20, jumpV: 6.6 };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const wrap = a => { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; };
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function aimDir(yaw, pitch) { const c = Math.cos(pitch); return { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c }; }

const CELL = 5;
/** 斜坡在 (x, z) 的高度；dir 是「往上」的方向 */
export function rampH(r, x, z) {
  const t = r.dir === 'x+' ? (x - r.x0) / (r.x1 - r.x0) : r.dir === 'x-' ? (r.x1 - x) / (r.x1 - r.x0) : r.dir === 'z+' ? (z - r.z0) / (r.z1 - r.z0) : (r.z1 - z) / (r.z1 - r.z0);
  return r.y0 + clamp(t, 0, 1) * (r.y1 - r.y0);
}

export class Terrain {
  /** level: { bounds:[x0,z0,x1,z1], boxes:[{x0,x1,y0,y1,z0,z1}], ramps:[…,dir] } */
  constructor(level) {
    this.b = level.bounds; this.boxes = level.boxes.filter(b => !b.ghost); this.ramps = level.ramps || [];
    this.dynamic = [];   // 能量壁壘這類臨時障礙（只擋子彈）
    this.solid = [];     // 關著的門與閘：擋人也擋子彈
    this.movers = (level.movers || []).map(m => ({ ...m, m0: m, dx: 0, dy: 0, dz: 0 }));   // 會移動的平台
    this.base = level.base ?? 0;   // 最底的地面高度；空中關卡是很深的負值，等於沒有地面
    this.index();
  }
  /** 車廂脫鉤：x 以西的地形全部拿掉；uncut 接回來 */
  cut(x) { this.full ||= [this.boxes, this.ramps]; this.boxes = this.full[0].filter(b => b.x1 > x + .02); this.ramps = this.full[1].filter(s => s.x1 > x + .02); this.index(); }
  uncut() { if (this.full) { [this.boxes, this.ramps] = this.full; this.full = null; this.index(); } }
  index() {
    this.grid = new Map();
    this.boxes.forEach(b => { for (let i = Math.floor((b.x0 - 1) / CELL); i <= Math.floor((b.x1 + 1) / CELL); i++) for (let j = Math.floor((b.z0 - 1) / CELL); j <= Math.floor((b.z1 + 1) / CELL); j++) { const k = i * 4096 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(b); } });
  }
  near(x, z) { return this.grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || []; }
  /** 身體放在 (x, y, z) 會不會卡到東西。lift：腳邊多高以內的障礙不算（可以踩上去） */
  blocked(x, y, z, lift = P.step, h = P.height, r = P.radius) {
    if (x - r < this.b[0] || x + r > this.b[2] || z - r < this.b[1] || z + r > this.b[3]) return true;
    for (const b of this.near(x, z)) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + lift < b.y1 && y + h > b.y0) return true;
    for (const b of this.movers) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + lift < b.y1 && y + h > b.y0) return true;
    for (const b of this.solid) if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + lift < b.y1 && y + h > b.y0) return true;
    for (const s of this.ramps) if (x > s.x0 - r * .5 && x < s.x1 + r * .5 && z > s.z0 - r * .5 && z < s.z1 + r * .5) { const g = rampH(s, x, z); if (g > y + lift && s.y0 < y + h && y < g) return true; }
    return false;
  }
  /** 腳下最高的可站面（不高於 y + lift） */
  ground(x, z, y, lift = P.step, r = P.radius * .7) {
    let g = this.base;
    for (const b of this.near(x, z)) if (b.y1 > g && b.y1 <= y + lift + 1e-4 && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) g = b.y1;
    for (const b of this.movers) if (b.y1 > g && b.y1 <= y + lift + 1e-4 && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1) g = b.y1;
    for (const s of this.ramps) if (x > s.x0 - .18 && x < s.x1 + .18 && z > s.z0 - .18 && z < s.z1 + .18) { const h = rampH(s, x, z); if (h > g && h <= y + lift + .15) g = h; }
    return g;
  }
  /** 射線打到地形的距離；沒打到回傳 max。out 會填法線與材質 */
  ray(o, d, max, out = null, team = null) {
    let t = max, nx = 0, ny = 1, nz = 0, hit = null;
    if (d.y < -1e-6) { const g = (this.base - o.y) / d.y; if (g > 0 && g < t) { t = g; hit = 'ground'; } }
    const test = b => {
      let t0 = 0, t1 = t, ax = -1, sg = 1;
      for (let k = 0; k < 3; k++) {
        const q = k === 0 ? 'x' : k === 1 ? 'y' : 'z', lo = b[q + '0'], hi = b[q + '1'];
        if (Math.abs(d[q]) < 1e-9) { if (o[q] < lo || o[q] > hi) return; continue; }
        let a = (lo - o[q]) / d[q], c = (hi - o[q]) / d[q], s = -1; if (a > c) { const m = a; a = c; c = m; s = 1; }
        if (a > t0) { t0 = a; ax = k; sg = s; } if (c < t1) t1 = c; if (t0 > t1) return;
      }
      if (ax >= 0 && t0 < t) { t = t0; nx = ax === 0 ? sg : 0; ny = ax === 1 ? sg : 0; nz = ax === 2 ? sg : 0; hit = b; }
    };
    for (const b of this.boxes) test(b); for (const b of this.movers) test(b);
    for (const b of this.dynamic) if (b.team !== team) test(b); for (const b of this.solid) if (!b.see) test(b);
    for (const s of this.ramps) {
      let t0 = 0, t1 = t, ok = true;
      for (const q of ['x', 'z']) { if (Math.abs(d[q]) < 1e-9) { if (o[q] < s[q + '0'] || o[q] > s[q + '1']) ok = false; continue; } let a = (s[q + '0'] - o[q]) / d[q], c = (s[q + '1'] - o[q]) / d[q]; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); }
      if (!ok || t0 > t1) continue;
      const f = k => o.y + d.y * k - rampH(s, o.x + d.x * k, o.z + d.z * k), f0 = f(t0), f1 = f(t1);
      if (f0 < 0 && o.y + d.y * t0 > s.y0 && t0 > 0) { t = t0; nx = -Math.sign(d.x); ny = 0; nz = 0; hit = s; }
      else if (f0 > 0 && f1 < 0) { t = t0 + (t1 - t0) * f0 / (f0 - f1); nx = 0; ny = 1; nz = 0; hit = s; }
    }
    if (out) { out.x = nx; out.y = ny; out.z = nz; out.hit = hit; }
    return t;
  }
  los(a, b, team = null) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1; return this.ray(a, { x: dx / L, y: dy / L, z: dz / L }, L, null, team) >= L - .02; }
}

/** 一格移動。a: {pos, vel, onGround, mantle}；wx, wz：想要的水平速度（公尺／秒） */
export function move(a, T, wx, wz, jump, dt) {
  const p = a.pos, v = a.vel;
  if (a.mantle) {                                   // 正在翻上矮牆
    p.y = Math.min(a.mantle.y, p.y + 5.2 * dt);
    if (p.y >= a.mantle.y - .02) { const nx = p.x + a.mantle.dx * 4 * dt, nz = p.z + a.mantle.dz * 4 * dt; if (!T.blocked(nx, p.y + .02, nz, .02)) { p.x = nx; p.z = nz; } a.mantle.t -= dt; if (a.mantle.t <= 0) { a.mantle = null; v.y = 0; } }
    else if ((a.mantle.life -= dt) <= 0) a.mantle = null;
    a.onGround = false; return;
  }
  // 保險：萬一身體落在障礙裡（例如從斜坡側邊掉下來），推到最近的空位，絕不讓玩家卡死
  if (T.blocked(p.x, p.y, p.z)) { let d = 0; for (let q = .06; q < .9 && !d; q += .06) for (let k = 0; k < 12 && !d; k++) { const x = p.x + Math.cos(k * .5236) * q, z = p.z + Math.sin(k * .5236) * q; if (!T.blocked(x, p.y, z)) { p.x = x; p.z = z; d = 1; } } if (!d) p.y += 3 * dt; }
  const k = 1 - Math.exp(-(a.onGround ? 14 : 3.5) * dt);
  v.x += (wx - v.x) * k; v.z += (wz - v.z) * k;
  if (jump && a.onGround) { v.y = P.jumpV; a.onGround = false; }
  let hitX = false, hitZ = false;
  // 衝刺時一格會走 0.7 公尺，切成小段才不會穿過薄牆
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(v.x), Math.abs(v.z)) * dt / .15)), h = dt / n, lift = a.onGround ? P.step : .1;   // 在空中不能「踩上」障礙，只能落在上面或翻越
  for (let i = 0; i < n; i++) {
    if (!hitX) { const nx = p.x + v.x * h; if (!T.blocked(nx, p.y, p.z, lift)) p.x = nx; else hitX = true; }
    if (!hitZ) { const nz = p.z + v.z * h; if (!T.blocked(p.x, p.y, nz, lift)) p.z = nz; else hitZ = true; }
  }
  a.bumped = hitX || hitZ;
  // 往矮牆走就自動翻越：前方被擋、牆頂在可翻高度內、上面站得下
  const L = Math.hypot(wx, wz);
  if (a.bumped && L > 1.5 && !a.noMantle) {
    const dx = wx / L, dz = wz / L, near = T.ground(p.x + dx * .4, p.z + dz * .4, p.y, P.mantle, .06), far = T.ground(p.x + dx * .75, p.z + dz * .75, p.y, P.mantle, .05),
      top = Math.max(near, far), rr = far >= near ? .75 : .4, fx = p.x + dx * rr, fz = p.z + dz * rr;   // 欄杆這種薄的障礙用近的那點
    a.pushT = (a.pushT || 0) + dt;
    if (top > p.y + P.step - .01 && a.pushT > .09 && !T.blocked(fx, top + .02, fz, .02) && !T.blocked(p.x, top + .02, p.z, .02)) { a.mantle = { y: top + .01, dx, dz, t: .2, life: .6 }; a.pushT = 0; v.x = v.z = v.y = 0; return; }
  } else a.pushT = 0;
  if (hitX) v.x = 0; if (hitZ) v.z = 0;
  // 垂直
  const g = T.ground(p.x, p.z, p.y, P.step, a.onGround ? P.radius * .7 : P.radius - .02);
  if (a.onGround && v.y <= 0 && p.y - g < .55) { p.y += (g - p.y) * Math.min(1, dt * 22); if (Math.abs(g - p.y) < .01) p.y = g; v.y = 0; return; }   // 貼地，上下樓梯不彈跳
  v.y -= P.grav * dt; let ny = p.y + v.y * dt;
  if (v.y > 0 && T.blocked(p.x, ny, p.z, .6)) { v.y = 0; ny = p.y; }
  if (ny <= g) { ny = g; if (v.y < 0) v.y = 0; a.onGround = true; } else a.onGround = false;
  p.y = ny;
}

/* ---------- 自動找路：從地形算出每一格可站的高度，相鄰且高度差走得過去就相連 ---------- */
export class Nav {
  constructor(T, size = 1) {
    this.T = T; this.s = size; const [x0, z0, x1, z1] = T.b;
    this.w = Math.floor((x1 - x0) / size); this.h = Math.floor((z1 - z0) / size); this.x0 = x0; this.z0 = z0;
    this.cells = new Array(this.w * this.h); this.nodes = [];
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) {
      const x = x0 + (i + .5) * size, z = z0 + (j + .5) * size, ys = new Set(T.base < -5 ? [] : [T.base]);
      for (const b of T.near(x, z)) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) ys.add(b.y1);
      if (T.base < 0 && T.near(x, z).some(b => b.y0 < T.base && b.y1 > T.base && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1)) ys.delete(T.base);   // 埋在樓板裡的不算
      for (const s of T.ramps) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) ys.add(rampH(s, x, z));
      const list = []; for (const y of ys) if (!T.blocked(x, y + .01, z, .45, 1.8, .38) && T.ground(x, z, y, .3, .05) <= y + .02) {   // 被地台蓋住的地面不算
        const n = { id: this.nodes.length, x, y, z, i, j, comp: 0 }; this.nodes.push(n); list.push(n); }
      this.cells[j * this.w + i] = list;
    }
    this.g = new Float32Array(this.nodes.length); this.from = new Int32Array(this.nodes.length); this.mark = new Int32Array(this.nodes.length); this.run = 0;
    let c = 0; for (const n of this.nodes) if (!n.comp) { c++; const st = [n]; n.comp = c; while (st.length) { const q = st.pop(); for (const [m] of this.adj(q)) if (!m.comp) { m.comp = c; st.push(m); } } }
  }
  /** 兩格之間有沒有隔著欄杆或薄牆（格子中心站得下，不代表中間走得過去） */
  open(n, m) { return !this.T.blocked((n.x + m.x) / 2, Math.max(n.y, m.y) + .01, (n.z + m.z) / 2, .45, 1.7, .13); }
  adj(n) {
    if (n.a) return n.a; const out = [], at = (i, j) => (i < 0 || j < 0 || i >= this.w || j >= this.h) ? null : this.cells[j * this.w + i].find(m => Math.abs(m.y - n.y) <= .62);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = at(n.i + di, n.j + dj); if (m && this.open(n, m)) out.push([m, 1 + Math.abs(m.y - n.y)]); }
    for (const [di, dj] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const m = at(n.i + di, n.j + dj), p = at(n.i + di, n.j), q = at(n.i, n.j + dj); if (m && p && q && Math.max(Math.abs(p.y - n.y), Math.abs(q.y - n.y), Math.abs(p.y - m.y), Math.abs(q.y - m.y)) < .2) out.push([m, 1.414 + Math.abs(m.y - n.y)]); }
    return n.a = out;
  }
  nearest(p, comp = 0) {
    const ci = Math.floor((p.x - this.x0) / this.s), cj = Math.floor((p.z - this.z0) / this.s); let best = null, bd = 1e9;
    for (let r = 0; r < 9 && bd > (r - 1) * this.s; r++)   // 頭頂上的樓層要算很遠，否則站在家具上會被當成在屋頂
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= this.w || j >= this.h) continue;
      for (const n of this.cells[j * this.w + i]) if ((!comp || n.comp === comp) && !(n.x < this.cx)) { const d = Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * (n.y > p.y + 1.2 ? 9 : 3); if (d < bd) { bd = d; best = n; } }
    }
    return best;
  }
  /** 起點：離得最近、而且中間沒有隔著牆或欄杆的格子 */
  reach(p) {
    const ci = Math.floor((p.x - this.x0) / this.s), cj = Math.floor((p.z - this.z0) / this.s), L = [];
    for (let j = cj - 2; j <= cj + 2; j++) for (let i = ci - 2; i <= ci + 2; i++) if (i >= 0 && j >= 0 && i < this.w && j < this.h) for (const n of this.cells[j * this.w + i]) if (Math.abs(n.y - p.y) < 1) L.push([Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 2, n]);
    L.sort((a, b) => a[0] - b[0]);
    for (const [d, n] of L) { let ok = true; for (let k = 1; k < 4 && ok; k++) ok = !this.T.blocked(p.x + (n.x - p.x) * k / 4, Math.max(p.y, n.y) + .01, p.z + (n.z - p.z) * k / 4, .3, 1.7, .3); if (ok && Math.abs(n.y - p.y) < .5) return n; }
    return (L.find(q => Math.abs(q[1].y - p.y) < .3) || L[0] || [0, this.nearest(p)])[1];   // 貼著斜坡側面時別選到坡上的格子
  }
  /** 關著的門底下的格子不能走；門全開時是 null */
  close(gates) { const S = new Set(); for (const q of gates) for (const n of this.nodes) if (n.x > q.x0 - .4 && n.x < q.x1 + .4 && n.z > q.z0 - .4 && n.z < q.z1 + .4 && n.y < q.y1 - .2 && n.y > q.y0 - 1) S.add(n.id); this.shut = S.size ? S : null; }
  /** A*；回傳路徑點，已把走得直的中間點拿掉 */
  path(a, b, cap = 6000) {
    const s = this.reach(a), e = s && this.nearest(b, s.comp); if (!s || !e) return []; if (s === e) return [e];
    const run = ++this.run, Z = this.shut, heap = [], push = (n, f) => { let i = heap.push([f, n]) - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break;[heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break;[heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
    const hEst = n => Math.hypot(n.x - e.x, n.z - e.z) + Math.abs(n.y - e.y);
    this.g[s.id] = 0; this.mark[s.id] = run; this.from[s.id] = -1; push(s, hEst(s)); let best = s, bh = hEst(s), found = false;
    while (heap.length && cap-- > 0) {
      const [f, n] = pop(); if (n === e) { found = true; break; } if (f > this.g[n.id] + hEst(n) + 1e-3) continue;
      for (const [m, c] of this.adj(n)) { if (Z && Z.has(m.id)) continue; const g = this.g[n.id] + c; if (this.mark[m.id] !== run || g < this.g[m.id] - 1e-4) { this.g[m.id] = g; this.mark[m.id] = run; this.from[m.id] = n.id; const h = hEst(m); if (h < bh) { bh = h; best = m; } push(m, g + h); } }
    }
    const raw = []; for (let c = (found ? e : best).id; c >= 0; c = this.from[c]) raw.push(this.nodes[c]); raw.reverse();
    const out = [raw[0]]; let i = 0; while (i < raw.length - 1) { let k = Math.min(raw.length - 1, i + 14); while (k > i + 1 && !this.straight(raw[i], raw[k])) k--; out.push(raw[k]); i = k; }
    return out;
  }
  straight(a, b) {
    if (Math.abs(a.y - b.y) > .05) return false; const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / .4);
    for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (this.T.blocked(x, a.y + .01, z, .45, 1.8, .42) || Math.abs(this.T.ground(x, z, a.y) - a.y) > .1) return false; }
    return true;
  }
}
