// 規則核心：角色、射擊、技能、敵人 AI、任務流程、小隊對抗。沒有畫面程式碼；發生的事用 emit(名稱, 資料) 通知外面
import { P, Terrain, Nav, move, clamp, wrap, dist2, aimDir } from './geo.js';
import { WEAPONS, OPS, FOES, DIFFS, TDM, NADES, dmgAt, gear } from './data.js';

const rnd = (a, b) => a + Math.random() * (b - a), TICK = 1 / 60;
const REGEN_WAIT = 4, REGEN = 22;
let navCache = new WeakMap();
const full = () => ({ smoke: NADES.smoke.n, flash: NADES.flash.n }), THROW = 15.5, NG = 16;

/** 投擲物飛一格；撞到東西會彈。預覽拋物線和真正的飛行用同一份。回傳撞擊速度（沒撞到是 0） */
export function nadeStep(T, n, dt) {
  const v = n.vel, p = n.pos; if (n.rest) return 0; v.y -= NG * dt; const sp = Math.hypot(v.x, v.y, v.z), L = sp * dt, d = { x: v.x / sp, y: v.y / sp, z: v.z / sp }, o = {}, t = T.ray(p, d, L + .07, o, n.team); let hit = 0;
  if (o.hit) { const m = Math.max(0, t - .07), dn = v.x * o.x + v.y * o.y + v.z * o.z; p.x += d.x * m; p.y += d.y * m; p.z += d.z * m; hit = Math.abs(dn); for (const k of ['x', 'y', 'z']) v[k] = (v[k] - dn * o[k]) * .68 - dn * o[k] * .38; if (o.y > .5 && Math.abs(v.y) < 1.1) { v.y = 0; if (Math.hypot(v.x, v.z) < .9) n.rest = true; } }
  else { p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; }
  const b = T.b; if (p.x < b[0] + .1 || p.x > b[2] - .1) { p.x = clamp(p.x, b[0] + .1, b[2] - .1); v.x *= -.3; } if (p.z < b[1] + .1 || p.z > b[3] - .1) { p.z = clamp(p.z, b[1] + .1, b[3] - .1); v.z *= -.3; } p.y = Math.max(.05, p.y); return hit;
}
/** 從角色手上丟出去的初始狀態 */
export function nadeFrom(T, a, yaw = a.yaw, pitch = a.pitch) {
  const e = { x: a.pos.x, y: a.pos.y + P.eye - .08, z: a.pos.z }, d = aimDir(yaw, Math.min(1.4, pitch + .13)), m = Math.max(0, Math.min(.45, T.ray(e, d, .6, null, a.team) - .12));
  return { team: a.team, pos: { x: e.x + d.x * m, y: e.y + d.y * m, z: e.z + d.z * m }, vel: { x: d.x * THROW + a.vel.x * .4, y: d.y * THROW + 1.2, z: d.z * THROW + a.vel.z * .4 }, rest: false };
}

/** 走到邊緣就重新找路；卡太久直接回到你身邊 */
const I0 = (a, w) => { a.ai.path = []; a.ai.pathT = 0; if ((a.edge = (a.edge || 0) + 1) > 60) { a.edge = 0; w.toMe(a); } };
export class World {
  /** o: { level, mode: 'story' | 'tdm', diff, op, emit } */
  constructor(o) {
    this.o = o; this.level = o.level; this.mode = o.mode; this.D = DIFFS[o.diff] || DIFFS.normal; this.emit = o.emit || (() => { });
    this.T = new Terrain(o.level);
    if (!navCache.has(o.level)) navCache.set(o.level, new Nav(this.T)); this.nav = navCache.get(o.level); this.nav.T = this.T;
    this.actors = []; this.items = []; this.zones = []; this.walls = []; this.nades = []; this.shells = []; this.clouds = []; this.smokeAt = 0; this.time = 0; this.acc = 0; this.ids = 1; this.scan = { t: 0, team: 0 };
    this.over = null; this.aiTurn = 0; this.rings = []; this.can = null; this.cut = new Set(); this.lit = new Set(); this.pours = []; this.seen = false; this.adrift = null; this.sw = (o.level.switches || []).map(s => ({ ...s, prog: 0 })); this.wind = { k: 0, warn: false }; this.water = -99; this.choices = { ...(o.choices || {}) }; this.mirror = o.mirror || { wi: 0 }; this.locked = o.mode === 'story' ? (o.level.locked || []).slice() : []; this.stats = { shots: 0, hits: 0, heads: 0, downs: 0, deaths: 0, time: 0 };
    const s = o.level.start; this.me = this.addPlayer(OPS[o.op] || OPS.seven, 1, s, true); this.equip(o.mods, o.kit);
    if (o.mode === 'tdm') this.initTDM(); else { this.items = (o.level.items || []).map(i => ({ ...i, on: !i.when || !!i.when(this.choices) })); this.step = -1; this.nextStep(); }
  }
  /** 角色現在這把槍的實際數值（含配件） */
  wOf(a, i = a.wi) { return (a.gear || WEAPONS)[i]; }
  /** 換上選好的配件，彈匣重新裝滿 */
  equip(mods, kit) { const a = this.me; a.kit = kit || a.kit || [0, 1, 2]; a.wi = a.kit.find(i => !this.locked.includes(i)) ?? 0; a.heat = 0; a.gear = WEAPONS.map(w => gear(w, mods?.[w.id])); a.ws.forEach((s, i) => { s.ammo = a.gear[i].mag; s.reload = 0; }); }
  base(team, pos) { return { id: this.ids++, team, pos: { x: pos[0], y: pos[1], z: pos[2] }, vel: { x: 0, y: 0, z: 0 }, yaw: pos[3] || 0, pitch: 0, onGround: true, alive: true, safe: pos.slice(0, 3), zapT: 0, cd: 0, sw: 0, hitT: 99, wi: 0, spread: 0, abT: 0, fireT: 99, blind: 0 }; }
  addPlayer(op, team, pos, isMe = false) {
    const a = Object.assign(this.base(team, pos), { op, isMe, name: op.name, color: op.color, hpMax: op.hp, shMax: op.sh, hp: op.hp, sh: op.sh, speed: op.speed, ws: WEAPONS.map(w => ({ ammo: w.mag, reload: 0 })), score: 0, deaths: 0, protect: 0, nades: full(), nadeT: 0 });
    this.actors.push(a); this.emit('add', a); return a;
  }
  addFoe(kind, pos, opt = {}) {
    const f = FOES[kind], hp = Math.round(f.hp * this.D.foeHp);
    const a = Object.assign(this.base(2, pos), { foe: f, kind, name: f.name, color: f.color, hpMax: hp, hp, shMax: f.sh, sh: f.sh, speed: f.speed, wi: f.wi, ws: WEAPONS.map(w => ({ ammo: 99, reload: 0 })), ai: this.newAI(opt), group: opt.group, noMantle: true, fly: f.fly, guard: f.guard || 0, inv: !!opt.inv, anchored: !!opt.anchored }); if (a.fly) { a.gy = a.pos.y; if (!f.still) a.pos.y += 1.2; } if (kind === 'nulla') { const w = this.mirror.wi || 0; a.wi = w; a.foe = { ...f, pref: [13, 7, 24][w] }; }
    this.actors.push(a); this.emit('add', a); return a;
  }
  newAI(o = {}) { return { state: o.alert ? 'hunt' : 'idle', home: null, path: [], pathT: rnd(0, .5), think: rnd(0, .3), seeT: 0, lost: 0, last: null, burst: 0, rest: rnd(.2, .8), aim: 0, ex: 0, ey: 0, side: Math.random() < .5 ? 1 : -1, sideT: 0, dash: 3, patrol: o.patrol, pi: 0, cover: 0 }; }
  remove(a) { const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); this.emit('remove', a); }
  eye(a) { return { x: a.pos.x, y: a.pos.y + (a.fly ? 1.2 : P.eye), z: a.pos.z }; }
  foesOf(t) { return this.actors.filter(a => a.team !== t && a.alive && !a.calm); }

  /* ---------- 射擊 ---------- */
  trace(a, o, d, max) {
    const n = {}, tw = this.T.ray(o, d, max, n, a.team); let t = tw, hit = null, head = false;
    for (const b of this.actors) {
      if (b === a || !b.alive || b.team === a.team || b.calm) continue;
      if (b.fly) { const x = o.x - b.pos.x, y = o.y - b.pos.y - 1.25, z = o.z - b.pos.z, B = x * d.x + y * d.y + z * d.z, q = B * B - (x * x + y * y + z * z - .23); if (q >= 0) { const k = -B - Math.sqrt(q); if (k > 0 && k < t) { t = k; hit = b; head = false; } } continue; }
      // 身體是直立圓柱（半徑 .38），頭是上方的球
      const ox = o.x - b.pos.x, oz = o.z - b.pos.z, A = d.x * d.x + d.z * d.z, B = ox * d.x + oz * d.z, C = ox * ox + oz * oz - .145, q = B * B - A * C;
      if (q >= 0 && A > 1e-9) { const k = (-B - Math.sqrt(q)) / A; if (k > 0 && k < t) { const y = o.y + d.y * k - b.pos.y; if (y > 0 && y < 1.52) { t = k; hit = b; head = false; } } }
      const hx = ox, hy = o.y - (b.pos.y + 1.66), hz = oz, hb = hx * d.x + hy * d.y + hz * d.z, hc = hx * hx + hy * hy + hz * hz - .036, hq = hb * hb - hc;
      if (hq >= 0) { const k = -hb - Math.sqrt(hq); if (k > 0 && k < t + .2) { t = Math.min(t, k); hit = b; head = true; } }
    }
    return { t, hit, head, n: hit ? null : n };
  }
  shoot(a, mul = 1, err = null) {
    const w = this.wOf(a), o = this.eye(a), sum = new Map(), ends = [];
    const sp = err != null ? err : w.spread * (1 - .7 * (a.heat || 0)) * (a.ads ? .25 : 1) + w.move * Math.min(1, Math.hypot(a.vel.x, a.vel.z) / 6) * (a.ads ? .5 : 1) + a.spread;
    if (w.heat) a.heat = Math.min(1, (a.heat || 0) + w.heat); if (w.arc) this.launch(a, w, sp, o, mul); else for (let i = 0; i < w.pellets; i++) {
      const an = w.pellets > 1 ? i * 2.4 : rnd(0, 6.28), rr = w.pellets > 1 ? sp * Math.sqrt((i + .3) / w.pellets) : sp * Math.sqrt(Math.random());
      const d = aimDir(a.yaw + Math.cos(an) * rr / Math.max(.3, Math.cos(a.pitch)), a.pitch + Math.sin(an) * rr), r = this.trace(a, o, d, w.range);
      ends.push({ x: o.x + d.x * r.t, y: o.y + d.y * r.t, z: o.z + d.z * r.t, hit: !!r.hit, n: r.n });
      if (r.hit && this.guarded(r.hit, a, o.y + d.y * r.t)) { r.hit.guard -= dmgAt(w, r.t) * mul; ends[ends.length - 1].block = true; this.emit('block', { a, t: r.hit, broke: r.hit.guard <= 0 }); this.alert(r.hit, a.pos); }
      else if (r.hit) { const e = sum.get(r.hit) || { d: 0, head: false }; e.d += dmgAt(w, r.t) * (r.head ? w.head : 1) * mul; e.head ||= r.head; sum.set(r.hit, e); }
    }
    a.fireT = 0; a.protect = 0; if (!a.foe) a.spread = Math.min(.03, a.spread + .0035 * (w.grow || 1));
    this.emit('shot', { a, w, wi: a.wi, ends });
    if (a.isMe) { this.stats.shots++; if (sum.size) this.stats.hits++; }
    for (const b of this.actors) if (b.ai && b.team !== a.team && b.ai.state === 'idle' && dist2(a.pos, b.pos) < (w.loud || 28)) this.alert(b, a.pos);
    for (const [t, e] of sum) this.damage(t, e.d, a, e.head);
  }
  /** 電漿榴彈：走拋物線，碰到牆、地面或敵人就爆 */
  launch(a, w, sp, o, mul) { const an = rnd(0, 6.28), rr = sp * Math.sqrt(Math.random()), d = aimDir(a.yaw + Math.cos(an) * rr, a.pitch + Math.sin(an) * rr); this.shells.push({ a, w, mul, t: 3, id: this.ids++, pos: { ...o }, vel: { x: d.x * w.arc.v, y: d.y * w.arc.v, z: d.z * w.arc.v } }); }
  /** 走一小段；撞到東西回傳 trace 的結果 */
  flyShell(s, dt) { const v = s.vel, p = s.pos; v.y -= s.w.arc.g * dt; const V = Math.hypot(v.x, v.y, v.z), d = { x: v.x / V, y: v.y / V, z: v.z / V }, L = V * dt, r = this.trace(s.a, p, d, L), h = r.hit || r.t < L - 1e-6, m = h ? Math.max(0, r.t - .12) : L; p.x += d.x * m; p.y += d.y * m; p.z += d.z * m; return h ? r : null; }
  tickShells(dt) { for (const s of this.shells) { s.t -= dt; const r = this.flyShell(s, dt); if (r || s.t <= 0) { s.t = 0; this.burst(s, r?.hit); } } if (this.shells.length) this.shells = this.shells.filter(s => s.t > 0); }
  burst(s, direct) {
    const { a, w, pos: p } = s, A = w.arc; let any = false; this.emit('burst', { a, w, pos: { ...p }, r: A.r });
    for (const b of this.actors.slice()) {
      if (!b.alive || b.calm || (b.team === a.team && b !== a)) continue; const cy = b.fly ? b.pos.y + 1.25 : clamp(p.y, b.pos.y + .2, b.pos.y + 1.6), d = Math.max(0, Math.hypot(b.pos.x - p.x, cy - p.y, b.pos.z - p.z) - .35); if (d > A.r || (b !== direct && !this.T.los(p, { x: b.pos.x, y: Math.max(cy, b.pos.y + .9), z: b.pos.z }, a.team))) continue;
      const dm = w.dmg * s.mul * (b === direct ? 1 : 1 - (1 - A.min) * d / A.r); if (b === a) { this.damage(a, dm * A.self, null); continue; }
      if (this.guarded(b, { pos: p }, b.pos.y + 1)) { b.guard -= dm; this.emit('block', { a, t: b, broke: b.guard <= 0 }); this.alert(b, a.pos); } else { any = true; this.damage(b, dm, a); }
    }
    if (a.isMe && any) this.stats.hits++; for (const b of this.actors) if (b.ai && b.team !== a.team && b.ai.state === 'idle' && dist2(p, b.pos) < (w.loud || 28)) this.alert(b, a.pos);
  }
  /** 瞄準時要抬高多少才打得到 L 公尺外 */
  arcUp(w, L) { return w.arc ? Math.atan(w.arc.g * L / (2 * w.arc.v * w.arc.v)) : 0; }
  /** 照現在的角度射出去會不會打到敵人 */
  arcTo(a, yaw, pitch, w) { const d = aimDir(yaw, pitch), s = { a, w, pos: this.eye(a), vel: { x: d.x * w.arc.v, y: d.y * w.arc.v, z: d.z * w.arc.v } }; let L = 0; for (let i = 0; i < 48; i++) { const r = this.flyShell(s, 1 / 30); L += w.arc.v / 30; if (r) return { ...r, t: L }; } return { t: L, hit: null }; }
  /** 盾兵：正面打不進去；繞背、打腳、閃到他，或把盾打壞都行 */
  guarded(t, a, y) { if (!(t.guard > 0) || t.blind > 0 || y - t.pos.y < .42) return false; const x = a.pos.x - t.pos.x, z = a.pos.z - t.pos.z, L = Math.hypot(x, z) || 1; return (-Math.sin(t.yaw) * x - Math.cos(t.yaw) * z) / L > .5; }
  damage(t, d, a, head = false) {
    if (this.quiet && t.foe && a?.isMe && t.ai?.state === 'idle') d *= 3;   // 沒被發現時的偷襲
    if (!t.alive || t.calm || t.protect > 0 || t.inv) { if (t.alive) this.emit('hit', { a, t, d: 0 }); return; }
    if (t.team === 1 && this.mode === 'story') d *= this.D.take * (t.ally ? .4 : 1);
    if (t.foe?.yield && t.hp + t.sh - d <= t.hpMax * t.foe.yield) { t.hp = Math.max(1, t.hpMax * t.foe.yield | 0); t.sh = 0; t.calm = true; t.vel.x = t.vel.z = 0; t.dash = null; this.emit('hit', { a, t, d, head, kill: true }); this.emit('yield', t); if (a?.isMe) this.stats.downs++; return; }
    const s = Math.min(t.sh, d); t.sh -= s; t.hp -= d - s; t.hitT = 0;
    const kill = t.hp <= 0; this.emit('hit', { a, t, d, head, kill, shield: s > 0, broke: s > 0 && t.sh <= 0 });
    if (t.ai) this.alert(t, a ? a.pos : t.pos, true);
    if (a && a.isMe && head) this.stats.heads++;
    // 後段的巡邏兵受傷時會丟煙掩護自己，全場共用冷卻
    else if (t.kind === 'trooper' && this.step >= 5 && t.hp < t.hpMax * .5 && this.time > this.smokeAt && Math.random() < .4) { this.smokeAt = this.time + 22; t.nades = { smoke: 1 }; t.nadeT = 0; this.throwNade(t, 'smoke', t.yaw, -.75); t.nades = null; }
    if (kill) this.down(t, a);
  }
  down(t, a) {
    t.hp = 0; t.alive = false; t.downT = 0; t.vel.x = t.vel.z = 0; this.emit('down', { t, a });
    if (a && a.isMe) this.stats.downs++; if (this.S?.type === 'score' && t.foe && a?.team === 1) this.st.score = (this.st.score || 0) + 1; if (t.isMe) this.stats.deaths++;
    if (this.mode === 'tdm') { if (a && !this.over) { a.score++; this.teams[a.team - 1]++; if (this.teams[a.team - 1] >= TDM.score) this.finish(a.team); } t.deaths++; t.respawn = TDM.respawn; }
    else if (t.foe && Math.random() < (t.foe.boss ? 1 : t.fly ? .15 : .4)) this.items.push({ type: 'med', x: t.pos.x, y: t.fly ? t.gy : this.dropY(t.pos), z: t.pos.z, on: true, drop: true });
  }
  /** 掉落物落到腳下的地面；半空中被打倒時才不會浮在撿不到的高度 */
  dropY(p) { const g = this.T.ground(p.x, p.z, p.y); return g > this.T.base - 1 && (this.T.base >= -5 || g > this.T.base + 1) ? g : p.y; }
  alert(b, pos, hurt = false) { const i = b.ai; i.last = { ...pos }; i.lost = 0; if (hurt) i.cover = Math.max(i.cover, Math.random() < .35 ? 1.6 : 0); if (i.state === 'idle') { i.state = 'hunt'; this.emit('alert', b); for (const c of this.actors) if (c.ai && c !== b && c.team === b.team && c.ai.state === 'idle' && c.alive && dist2(c.pos, b.pos) < 14) { c.ai.state = 'hunt'; c.ai.last = { ...pos }; } } }

  /* ---------- 技能 ---------- */
  ability(a, mx = 0, mz = 0) {
    if (!a.alive || a.abT > 0 || !a.op) return false; const s = Math.sin(a.yaw), c = Math.cos(a.yaw);
    if (a.op.ab === 'dash') { let x = mx * c - mz * s, z = -mx * s - mz * c; const L = Math.hypot(x, z); if (L < .2) { x = -s; z = -c; } else { x /= L; z /= L; } a.dash = { x, z, t: .17 }; }
    else if (a.op.ab === 'scan') { if (this.scanFor) this.scanFor[a.team] = 5; else this.scanFor = { [a.team]: 5 }; this.scanFrom = { ...a.pos }; }
    else if (a.op.ab === 'wall') { const ax = Math.abs(s) > Math.abs(c), px = a.pos.x - s * 2, pz = a.pos.z - c * 2, w = { x0: px - (ax ? .15 : 2.2), x1: px + (ax ? .15 : 2.2), z0: pz - (ax ? 2.2 : .15), z1: pz + (ax ? 2.2 : .15), y0: a.pos.y, y1: a.pos.y + 2.3, team: a.team, t: 8 }; this.T.dynamic.push(w); this.walls.push(w); }
    else if (a.op.ab === 'heal') this.zones.push({ x: a.pos.x, y: a.pos.y, z: a.pos.z, r: 5, t: 6, team: a.team });
    a.abT = a.op.cd; this.emit('ability', a); return true;
  }

  /* ---------- 干擾裝備 ---------- */
  throwNade(a, kind, yaw, pitch) {
    if (!a.alive || a.nadeT > 0 || !(a.nades?.[kind] > 0)) return false; a.nades[kind]--; a.nadeT = .7; a.protect = 0;
    const n = { ...nadeFrom(this.T, a, yaw, pitch), kind, a, t: NADES[kind].fuse, id: this.ids++ }; this.nades.push(n); this.emit('throw', n); return true;
  }
  tickNades(dt) {
    for (const n of this.nades) { n.t -= dt; const v = nadeStep(this.T, n, dt); if (v > 1.2) this.emit('bounce', { n, v }); if (n.rest && n.kind === 'smoke') n.t = Math.min(n.t, .12); if (n.t <= 0) this.pop(n); }
    this.nades = this.nades.filter(n => n.t > 0); for (const c of this.clouds) { c.t -= dt; c.age += dt; } this.clouds = this.clouds.filter(c => c.t > 0);
  }
  pop(n) {
    const N = NADES[n.kind], p = n.pos; if (n.kind === 'smoke') { const c = { x: p.x, y: p.y + 1.25, z: p.z, r: N.r, t: N.time, age: 0 }; this.clouds.push(c); this.emit('smoke', c); return; }
    const o = { x: p.x, y: p.y + .25, z: p.z }; this.emit('flash', { pos: o });
    for (const b of this.actors) {
      if (!b.alive || (b.team === n.team && b !== n.a)) continue; const e = this.eye(b), dx = o.x - e.x, dy = o.y - e.y, dz = o.z - e.z, d = Math.hypot(dx, dy, dz); if (d > N.r || !this.sees(e, o)) continue;
      const f = aimDir(b.yaw, b.pitch), look = (f.x * dx + f.y * dy + f.z * dz) / (d || 1), k = (1 - .55 * d / N.r) * (look > .5 ? 1 : look > -.1 ? .6 : .22) * (b.foe?.boss ? .45 : 1) * (b === n.a ? .6 : b.isMe ? .75 : 1);
      b.blind = Math.max(b.blind, N.time * k); this.emit('blind', { a: b, t: b.blind }); if (b.ai) this.alert(b, n.a.pos);
    }
  }
  /** 兩點之間有沒有夠厚的煙；離得很近還是看得到 */
  smoked(a, b) {
    if (!this.clouds.length) return false; const S = 1.55, dx = b.x - a.x, dy = (b.y - a.y) * S, dz = b.z - a.z, L = Math.hypot(dx, dy, dz); if (L < 2.4) return false; let sum = 0;
    for (const c of this.clouds) { const r = c.r * Math.min(1, c.age / NADES.smoke.grow) * Math.min(1, c.t / 2.5), x = a.x - c.x, y = (a.y - c.y) * S, z = a.z - c.z, B = (x * dx + y * dy + z * dz) / L, q = B * B - (x * x + y * y + z * z - r * r); if (q > 0) { const s = Math.sqrt(q); sum += Math.max(0, Math.min(L, -B + s) - Math.max(0, -B - s)); } } return sum > 1.7;
  }
  sees(a, b, team = null) { return !this.smoked(a, b) && this.T.los(a, b, team); }

  /* ---------- 玩家輸入。i: {mx, mz, yaw, pitch, sprint, jump, fire, reload, sw, ability, ads} ---------- */
  control(a, i, dt) {
    if (!a.alive) return; if (Number.isFinite(i.yaw)) { a.yaw = wrap(i.yaw); a.pitch = clamp(i.pitch, -1.5, 1.5); }
    const w = this.wOf(a), st = a.ws[a.wi]; a.ads = !!i.ads && st.reload <= 0; a.sprint = !!i.sprint && i.mz > .5 && !i.fire && !a.ads && a.fireT > .25;
    let L = Math.hypot(i.mx, i.mz), k = L > 1 ? 1 / L : 1; const v = a.speed * (a.sprint ? 1.38 : 1) * (a.ads ? .62 : 1) * (w.walk || 1), s = Math.sin(a.yaw), c = Math.cos(a.yaw);
    let wx = (i.mx * c - i.mz * s) * k * v, wz = (-i.mx * s - i.mz * c) * k * v;
    if (a.dash) { wx = a.dash.x * 42; wz = a.dash.z * 42; a.vel.x = wx; a.vel.z = wz; a.dash.t -= dt; if (a.dash.t <= 0) { a.dash = null; a.vel.x *= .2; a.vel.z *= .2; } }
    if (a.isMe && this.wind.k > 0 && this.exposed(a)) { wx += this.level.wind.dir[0] * this.level.wind.f * this.wind.k; wz += this.level.wind.dir[1] * this.level.wind.f * this.wind.k; }
    if (a.isMe && this.water > a.pos.y + .5) { wx *= .74; wz *= .74; }
    move(a, this.T, wx, wz, i.jump, dt);
    if (i.sw != null && i.sw !== a.wi && WEAPONS[i.sw] && (!a.kit || a.kit.includes(i.sw)) && !(this.locked && this.locked.includes(i.sw))) { st.reload = 0; a.wi = i.sw; a.sw = .4; this.emit('switch', a); return; }
    if (i.ability) this.ability(a, i.mx, i.mz); if (i.throw) this.throwNade(a, i.throw);
    if (i.reload && st.ammo < w.mag && st.reload <= 0) { st.reload = w.reload; this.emit('reload', a); }
    if (i.fire && a.cd <= 0 && a.sw <= 0 && st.reload <= 0) {
      if (st.ammo > 0) { st.ammo--; a.cd = 1 / w.rate; this.shoot(a); }
      if (st.ammo <= 0 && st.reload <= 0) { st.reload = w.reload; this.emit('reload', a); }
    }
  }
  timers(a, dt) {
    a.cd -= dt; a.sw -= dt; a.hitT += dt; a.fireT += dt; if (a.heat > 0 && a.fireT > .25) a.heat = Math.max(0, a.heat - dt * .9); a.blind = Math.max(0, a.blind - dt); if (a.nadeT > 0) a.nadeT -= dt; a.abT = Math.max(0, a.abT - dt); a.spread = Math.max(0, a.spread - dt * .045); if (a.protect > 0) a.protect -= dt;
    if (!a.alive) { a.downT += dt; return; }
    if (!a.foe) { const st = a.ws[a.wi]; if (st.reload > 0 && (st.reload -= dt) <= 0) { st.reload = 0; st.ammo = this.wOf(a).mag; } }
    if (a.shMax && a.hitT > REGEN_WAIT + (a.foe ? 3 : 0) && a.sh < a.shMax) a.sh = Math.min(a.shMax, a.sh + REGEN * dt);
  }

  /* ---------- AI（敵人與對戰機器人共用） ---------- */
  think(a, dt) {
    if (a.foe?.still) return; if (a.civ) return this.follow(a, dt);
    const I = a.ai, F = a.foe || { pref: a.wi === 1 ? 6 : a.wi === 2 ? 32 : 16, burst: [4, 8], rest: [.35, .9], skill: .9, dmg: 1, rate: 0, aimT: a.wi === 2 ? .5 : 0 }, D = this.D, e = this.eye(a);
    if (a.calm) { a.vel.x = a.vel.z = 0; move(a, this.T, 0, 0, false, dt); return; }
    let mx = 0, mz = 0, face = null; I.think -= dt; I.pathT -= dt; I.sideT -= dt; I.cover -= dt; I.dash -= dt; I.rest -= dt;
    // 被閃到：看不見、不能開火，抱著頭亂晃
    if (a.blind > 0) { I.vis = false; I.target = null; I.seeT = 0; I.burst = 0; I.aim = 0; I.hide = null; a.dash = null; const w = this.time * 1.7 + a.id * 2; a.yaw = wrap(a.yaw + Math.sin(w * 1.3) * 1.8 * dt); a.pitch += (-.35 - a.pitch) * Math.min(1, dt * 5); const x = Math.sin(w) * a.speed * .28, z = Math.cos(w * .8) * a.speed * .28; if (a.fly) return this.flyMove(a, x, z, dt); const edge = (a.pos.y > 1 || this.T.base < -5) && a.pos.y - this.T.ground(a.pos.x + x * .3, a.pos.z + z * .3, a.pos.y) > .9; move(a, this.T, edge ? 0 : x, edge ? 0 : z, false, dt); return; }
    if (I.think <= 0) {
      I.think = rnd(.14, .24); let best = null, bs = 1e9; const f = aimDir(a.yaw, 0);
      for (const t of this.actors) { if (t.team === a.team || !t.alive || t.calm) continue; const d = dist2(t.pos, a.pos); if (d > (a.ally ? 30 : a.foe && !a.foe.boss ? this.sight(t.pos) : 62)) continue; if (this.quiet && (a.ally && t.ai?.state === 'idle' || t.ally && I.state === 'idle')) continue; const front = ((t.pos.x - a.pos.x) * f.x + (t.pos.z - a.pos.z) * f.z) / (d || 1);
        if (I.state === 'idle' && (this.quiet ? (front < .45 || d > 19) && d > 2.2 : (front < .25 || d > (F.pref > 30 ? 50 : 30)) && d > 5)) continue; if (!this.sees(e, { x: t.pos.x, y: t.pos.y + 1.3, z: t.pos.z }, a.team)) continue; if (d < bs) { bs = d; best = t; } }
      // 潛行：看到你要累積一下才會確定，離開視線就慢慢忘掉
      if (this.quiet && I.state === 'idle') { I.sus = Math.max(0, (I.sus || 0) + (best ? .19 * (bs < 8 ? 1.7 : 1) : -.12)); if (best && I.sus < 1.1) { a.yaw += clamp(wrap(Math.atan2(a.pos.x - best.pos.x, a.pos.z - best.pos.z) - a.yaw), -.25, .25); best = null; } }
      if (best) { if (I.target !== best) { I.seeT = 0; I.ex = rnd(-.09, .09); I.ey = rnd(-.04, .04); } I.target = best; I.vis = true; I.lost = 0; this.alert(a, best.pos); } else I.vis = false;
    }
    const t = I.target; if (t && (!t.alive || t.calm)) { I.target = null; I.vis = false; }
    if (!I.vis) I.lost += dt;
    if (t && t.alive && I.vis) {
      I.seeT += dt; const dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z, d = Math.hypot(dx, dz) || .01; face = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(t.pos.y + 1.15 - e.y, d) };
      const err = .028 * F.skill * D.err * (1 + Math.min(1.2, Math.hypot(t.vel.x, t.vel.z) / 7)) * (I.seeT < 1.2 ? 1.8 : 1); I.ex += (rnd(-1, 1) * err - I.ex) * Math.min(1, dt * 5); I.ey += (rnd(-1, 1) * err * .6 - I.ey) * Math.min(1, dt * 5);
      // 站位：保持喜歡的距離，左右移動；剛受傷會往看不到你的地方躲
      if (I.sideT <= 0) { I.side = -I.side; I.sideT = rnd(.9, 2.4); }
      const fwd = d > F.pref * 1.25 ? 1 : d < F.pref * .6 ? -.8 : 0, sd = F.pref > 30 ? (I.sideT > 1.6 ? .5 : 0) : .7;
      if (fwd > 0 && d > 6) { const g = this.walkTo(a, t.pos, dt); mx = g.x + dz / d * I.side * .25; mz = g.z - dx / d * I.side * .25; } else { mx = dx / d * fwd + dz / d * I.side * sd; mz = dz / d * fwd - dx / d * I.side * sd; I.path = []; }
      if (I.cover > 0) { if (!I.hide) I.hide = this.findCover(a, t); if (I.hide) { const g = this.walkTo(a, I.hide, dt); mx = g.x; mz = g.z; } } else I.hide = null;
      if (F.ring) { I.ring = (I.ring ?? 3) - dt; if (I.ring <= 0 && d < 24) { I.ring = F.ring; this.rings.push({ x: a.pos.x, y: a.pos.y, z: a.pos.z, r: -9 * .95, max: 21, a, hit: false }); this.emit('ring', { a, pos: { ...a.pos } }); } }
      if (F.dash && I.dash <= 0 && d < (F.pref > 20 ? 40 : 16) && d > 4) { I.dash = F.dash; const s = I.side * .8; let x = dx / d + dz / d * s, z = dz / d - dx / d * s; const L = Math.hypot(x, z); a.dash = { x: x / L, z: z / L, t: .15 }; this.emit('ability', a); }
      if (a.nades && a.nadeT <= 0 && !I.burst && Math.random() < dt * .22) { const kind = a.hp < a.hpMax * .5 ? 'smoke' : d > 7 && d < 15 ? 'flash' : null; if (kind) this.throwNade(a, kind, face.yaw, kind === 'smoke' ? -.35 : clamp(.5 * Math.asin(Math.min(1, NG * d / THROW ** 2)) - .13 + (t.pos.y - a.pos.y) / d * .8, -.5, 1)); }
      // 開火：要有射擊名額（同時開火的敵人有上限）、有反應時間
      const ready = I.seeT > D.react + (F.boss ? 0 : .15) && Math.abs(wrap(face.yaw - a.yaw)) < .22;
      if (ready && I.rest <= 0 && I.burst <= 0 && this.token(a)) { I.burst = Math.round(rnd(F.burst[0], F.burst[1] + .49)); I.aim = F.aimT || 0; if (I.aim) this.emit('telegraph', { a, t: I.aim }); }
      if (I.burst > 0) {
        if (I.aim > 0) { I.aim -= dt; mx = mz = 0; if (I.aim > .25) { I.ex *= .9; I.ey *= .9; } }
        else if (a.cd <= 0) { const w = WEAPONS[a.wi]; if (!a.foe) { const st = a.ws[a.wi]; if (st.reload > 0) I.burst = 0; else { st.ammo--; if (st.ammo <= 0) st.reload = w.reload; } } if (I.burst > 0) { a.cd = 1 / (F.rate || w.rate); this.shoot(a, a.ally ? .5 : F.dmg, w.pellets > 1 ? w.spread * 1.15 : .006); if (--I.burst <= 0) I.rest = rnd(F.rest[0], F.rest[1]); } }
      }
    } else {
      I.burst = 0; I.aim = 0;
      // 對戰：沒有線索就往某個對手附近走，不會整場各走各的
      if (a.ally) { const m = this.me, d = dist2(m.pos, a.pos); if (d > 26 && m.onGround) this.toMe(a); else if (d > 4.5) { const g = this.walkTo(a, m.pos, dt); mx = g.x; mz = g.z; } }
      else if (I.state === 'hunt' && a.op && (!I.last || I.lost > 5)) { const L = this.foesOf(a.team), q = L[Math.random() * L.length | 0]; if (q) { I.last = { x: q.pos.x + rnd(-6, 6), y: q.pos.y, z: q.pos.z + rnd(-6, 6) }; I.lost = 0; } }
      if (a.ally) { /* 隊友只跟著你，不自己去找敵人 */ }
      else if (I.state === 'hunt' && I.last) { const g = this.walkTo(a, I.last, dt); mx = g.x; mz = g.z; if (g.done || I.lost > 7) { if (a.foe && this.mode === 'story' && I.hunter) I.last = { ...this.me.pos }; else { const n = this.nav.nodes[Math.random() * this.nav.nodes.length | 0], h = this.nav.nearest(a.pos); if (h && n.comp === h.comp && dist2(n, a.pos) < (a.foe ? 18 : 60)) { I.last = { x: n.x, y: n.y, z: n.z }; I.lost = 0; } } } }
      else if (I.patrol) { const q = I.patrol[I.pi % I.patrol.length], g = this.walkTo(a, { x: q[0], y: q[1], z: q[2] }, dt); mx = g.x * .4; mz = g.z * .4; if (g.done) I.pi++; }
      if (mx || mz) face = { yaw: Math.atan2(-mx, -mz), pitch: 0 };
    }
    if (face) { const r = (F.boss ? 7 : 4.6) * dt; a.yaw = wrap(a.yaw + clamp(wrap(face.yaw + (I.vis ? I.ex : 0) - a.yaw), -r, r)); a.pitch += clamp(face.pitch + (I.vis ? I.ey : 0) - a.pitch, -r, r); }
    for (const b of this.actors) if (b !== a && b.alive && b.team === a.team) { const x = a.pos.x - b.pos.x, z = a.pos.z - b.pos.z, d = Math.hypot(x, z); if (d < 1.3 && d > .01) { mx += x / d * .7; mz += z / d * .7; } }
    if (a.anchored) mx = mz = 0; const L = Math.hypot(mx, mz), k = L > 1 ? 1 / L : 1; let wx = mx * k * a.speed, wz = mz * k * a.speed; if (a.fly) return this.flyMove(a, wx, wz, dt);
    if (a.dash) { wx = a.vel.x = a.dash.x * 38; wz = a.vel.z = a.dash.z * 38; if ((a.dash.t -= dt) <= 0) { a.dash = null; a.vel.x = a.vel.z = 0; } }
    // 不要自己走下高台
    else if ((I.vis && a.pos.y > 1 || this.T.base < -5) && L > .1 && a.pos.y - this.T.ground(a.pos.x + wx / a.speed * .8, a.pos.z + wz / a.speed * .8, a.pos.y) > .9) { wx = wz = 0; I.sideT = 0; }
    // 強風：站在橋邊又沒有東西擋的敵人會被吹下去
    if (a.foe && !a.foe.boss && !a.dash && this.wind.k > .5 && this.brink(a)) { const w = this.level.wind; wx = w.dir[0] * w.f * 1.15; wz = w.dir[1] * w.f * 1.15; if (!a.blown) { a.blown = true; this.emit('blown', a); } }
    move(a, this.T, wx, wz, false, dt);
    if (a.bumped && L > .3) { I.stuck = (I.stuck || 0) + dt; if (I.stuck > .5) { I.stuck = 0; I.path = []; I.pathT = 0; I.side = -I.side; } } else I.stuck = 0;
  }
  /** 飛行：貼著地形浮在頭頂高度，撞牆就滑開 */
  flyMove(a, wx, wz, dt) {
    const p = a.pos, v = a.vel, T = this.T, k = Math.min(1, dt * 4), ok = (x, z) => !T.blocked(x, p.y + .75, z, 0, .95, .38); v.x += (wx - v.x) * k; v.z += (wz - v.z) * k; a.bumped = false;
    if (ok(p.x + v.x * dt, p.z)) p.x += v.x * dt; else { v.x *= -.3; a.bumped = true; } if (ok(p.x, p.z + v.z * dt)) p.z += v.z * dt; else { v.z *= -.3; a.bumped = true; }
    const g = T.ground(p.x, p.z, p.y + .2); if (g > T.base - 1 && (T.base >= -5 || g > T.base + 1)) a.gy = g; p.y += (a.gy + 1.25 + Math.sin(this.time * 2.3 + a.id * 1.7) * .22 - p.y) * Math.min(1, dt * 3); a.onGround = true;
    if (a.bumped) { a.ai.side = -a.ai.side; a.ai.sideT = .6; }
  }
  /** 被護送的人：跟著你走，不參戰也不會受傷 */
  follow(a, dt) { a.ai.pathT -= dt; const m = this.me, d = dist2(m.pos, a.pos), i = this.actors.filter(b => b.civ).indexOf(a), keep = 2.6 + i * 1.3; let x = 0, z = 0; if (d > 30 && m.onGround) this.toMe(a); else if (d > keep) { const g = this.walkTo(a, m.pos, dt); x = g.x; z = g.z; } const L = Math.hypot(x, z), sp = a.speed * (d > 9 ? 1.25 : 1); if (L > .1) a.yaw = wrap(a.yaw + clamp(wrap(Math.atan2(-x, -z) - a.yaw), -6 * dt, 6 * dt)); const ed = this.T.base < -5 && L && a.pos.y - this.T.ground(a.pos.x + x / L * .6, a.pos.z + z / L * .6, a.pos.y) > .9; if (ed) I0(a, this); move(a, this.T, L && !ed ? x / L * sp : 0, L && !ed ? z / L * sp : 0, false, dt); }
  addCiv(p) { const a = this.addFoe('worker', [p[0], p[1], p[2], 0]); a.team = 1; a.civ = a.calm = true; return a; }
  /** 平台移動，站在上面的人一起走 */
  tickMovers() {
    for (const b of this.T.movers) { const o = b.m0, T = o.T, t = ((this.time + (o.ph || 0)) % T) / T, k = t < .5 ? Math.min(1, Math.max(0, (t - .1) / .3)) : 1 - Math.min(1, Math.max(0, (t - .6) / .3)), e = k * k * (3 - 2 * k), x = o.to[0] * e, y = o.to[1] * e, z = o.to[2] * e, ax = x - b.dx, ay = y - b.dy, az = z - b.dz; if (!ax && !ay && !az) continue;
      for (const a of this.actors) if (a.alive && !a.fly && Math.abs(a.pos.y - b.y1) < .12 && a.vel.y <= .1 && a.pos.x > b.x0 - .25 && a.pos.x < b.x1 + .25 && a.pos.z > b.z0 - .25 && a.pos.z < b.z1 + .25) { a.pos.x += ax; a.pos.y += ay; a.pos.z += az; }
      b.dx = x; b.dy = y; b.dz = z; for (const q of ['x', 'y', 'z']) { b[q + '0'] = o[q + '0'] + b['d' + q]; b[q + '1'] = o[q + '1'] + b['d' + q]; } }
  }
  /** 抉擇：畫面端選好後呼叫 */
  pick(k) { const S = this.S; if (S?.type !== 'choice') return; this.choices[S.key] = k; this.emit('picked', { key: S.key, k }); this.nextStep(); }
  /** 隊友落後太多就出現在你附近 */
  toMe(a) { const n = this.nav.nearest(this.me.pos); if (!n) return; const m = this.nav.nearest({ x: this.me.pos.x + Math.sin(this.me.yaw) * 3, y: this.me.pos.y, z: this.me.pos.z + Math.cos(this.me.yaw) * 3 }, n.comp) || n; Object.assign(a.pos, { x: m.x, y: m.y, z: m.z }); a.ai.path = []; a.vel.x = a.vel.z = 0; }
  addAlly(id) { if (this.actors.some(a => a.ally && a.op.id === id)) return; const a = this.addPlayer(OPS[id], 1, [this.me.pos.x, this.me.pos.y, this.me.pos.z, this.me.yaw]); a.ally = true; a.ai = this.newAI({ alert: true }); const c = this.actors.find(b => b.calm && b.foe?.model === id && !b.civ); if (c) { Object.assign(a.pos, c.pos); a.yaw = c.yaw; this.remove(c); } else this.toMe(a); }
  token(a) { if (a.foe?.boss || this.mode === 'tdm') return true; let n = 0; for (const b of this.actors) if (b !== a && b.ai && b.alive && b.foe && b.ai.burst > 0) n++; return n < this.D.tokens; }
  walkTo(a, p, dt) {
    const I = a.ai; const from = a.fly ? { x: a.pos.x, y: a.gy, z: a.pos.z } : a.pos; if (I.pathT <= 0 && (!I.path.length || !I.pathTo || Math.hypot(I.pathTo.x - p.x, I.pathTo.z - p.z) > 2.5)) { I.pathT = rnd(.5, .9); if (this.aiTurn < 2) { this.aiTurn++; I.path = this.nav.path(from, p); I.pathTo = { ...p }; } else I.pathT = .05; }
    while (I.path.length && Math.hypot(I.path[0].x - a.pos.x, I.path[0].z - a.pos.z) < .45) I.path.shift();
    if (!I.path.length) return { x: 0, z: 0, done: dist2(a.pos, p) < 2 || (I.pathTo && I.pathT > 0) }; const n = I.path[0], x = n.x - a.pos.x, z = n.z - a.pos.z, L = Math.hypot(x, z) || 1; return { x: x / L, z: z / L, done: false };
  }
  findCover(a, t) { const e = this.eye(t); let best = null, bd = 1e9; const h = this.nav.nearest(a.pos); if (!h) return null; for (let i = 0; i < 14; i++) { const n = this.nav.nearest({ x: a.pos.x + rnd(-8, 8), y: a.pos.y, z: a.pos.z + rnd(-8, 8) }, h.comp); if (!n || this.T.los(e, { x: n.x, y: n.y + 1.2, z: n.z })) continue; const d = dist2(n, a.pos); if (d < bd) { bd = d; best = { x: n.x, y: n.y, z: n.z }; } } return best; }

  /* ---------- 任務 ---------- */
  nextStep() {
    if (this.S?.type === 'score') for (const a of this.actors.slice()) if (a.foe && a.alive) this.remove(a);
    do this.step++; while (this.level.mission[this.step]?.when && !this.level.mission[this.step].when(this.choices)); const S = this.level.mission[this.step]; if (!S) { this.finish(1); return; }
    this.S = S; this.st = { t: 0, prog: 0, wave: 0, idle: 0, score: 0, next: 0, pts: (S.points || []).map(p => ({ at: p, prog: 0, done: false })) }; this.gates();
    const sneak = this.quiet && this.step === this.level.quiet; this.quiet = !!S.quiet || this.level.quiet != null && this.step < this.level.quiet; if (sneak && this.level.sneak) { const k = this.seen ? 0 : 1; this.choices[this.level.sneak] = k; this.emit('picked', { key: this.level.sneak, k }); this.emit('sneak', k); } if (S.go) { const g = S.go; for (const a of this.actors) if (a.isMe || a.ally || a.civ) { Object.assign(a.pos, { x: g[0] + (a.isMe ? 0 : rnd(-1.4, 1.4)), y: g[1] + .05, z: g[2] + (a.isMe ? 0 : rnd(-1.4, 1.4)) }); a.vel.x = a.vel.y = a.vel.z = 0; a.yaw = g[3] || 0; a.safe = g.slice(0, 3); a.dash = a.mantle = null; } this.emit('go', g); } const lv = typeof S.leave2 === 'function' ? S.leave2(this.choices) : S.leave2; if (lv) for (const a of this.actors.slice()) if (a.ally && a.op.id === lv) this.remove(a); const al = typeof S.ally === 'function' ? S.ally(this.choices) : S.ally; if (al) this.addAlly(al); if (S.type === 'choice') this.emit('choice', S); if (S.clean) for (const a of this.actors.slice()) if (a.foe && a.alive && !a.civ) this.remove(a); if (S.keep) for (const a of this.actors) if (a.foe && a.alive && a.kind === S.keep) { a.group = this.step; a.inv = a.anchored = false; } if (S.cp) this.cp = S.cp;
    this.emit('objective', S); if (S.say) this.emit('say', S.say); this.spawnGroup(S.spawn, S);
    if (this.mode === 'story') this.me.nades = full(); this.ph = 0; if (S.civ === false) for (const a of this.actors.slice()) if (a.civ) this.remove(a);
    if (S.unlock != null && this.locked) this.locked = this.locked.filter(x => x !== S.unlock);
  }
  /** 依目前進度決定哪些門關著 */
  gates() { this.T.solid = this.mode === 'story' ? (this.level.gates || []).filter(g => g.shut ? g.shut(this.step, this.choices, this) : this.step < g.until && this.step >= (g.from || 0)) : (this.level.gates || []).filter(g => g.tdm); this.nav.close(this.T.solid); this.emit('gates', this.T.solid); }
  spawnGroup(list, S) { for (const [kind, x, y, z, opt] of list || []) { if (this.adrift && x < this.adrift.x) continue; if (S.keep === kind && this.actors.some(b => b.kind === kind && b.alive)) continue; const a = this.addFoe(kind, [x, y, z, rnd(-3, 3)], { ...(opt || {}), group: this.step, alert: S.alert || opt?.alert }); if (S.alert || opt?.alert) { a.ai.last = { ...this.me.pos }; a.ai.hunter = true; } else { const d = Math.atan2(-(this.me.pos.x - x), -(this.me.pos.z - z)); a.yaw = d + rnd(-.8, .8); } } }
  tickMission(dt) {
    const S = this.S, s = this.st, me = this.me; if (!S || this.over) return; s.t += dt; if (!me.alive) return;
    const valves = S.type === 'clear' && S.spawn?.some(q => q[0] === 'valve'), left = this.actors.filter(a => a.foe && a.alive && !a.calm && a.group === this.step && (!valves || a.foe.still)).length, near = S.at && Math.hypot(me.pos.x - S.at[0], me.pos.z - S.at[2]) < (S.r || 3) && Math.abs(me.pos.y - S.at[1]) < 2.5;
    s.left = left; s.valves = valves; s.idle += dt; if (S.hint && s.idle > 40) { s.idle = 0; this.emit('say', [S.hint]); }
    if (S.limit && s.t > S.limit) { this.emit('late'); me.protect = 0; me.sh = 0; this.damage(me, 99999, null); return; }
    const wq = typeof S.water === 'function' ? S.water(this.choices) : S.water; if (wq) this.water = Math.min(wq[2], wq[0] + wq[1] * s.t); else if (!this.level.keepWater) this.water = -99;
    // 頭目階段：血量掉到門檻就叫援軍、換位置、換武器
    const boss = S.phases && this.actors.find(a => a.foe?.boss && a.alive && !a.calm), P2 = S.phases?.[this.ph || 0]; if (boss && P2 && (boss.hp / boss.hpMax) <= P2.at) { this.ph = (this.ph || 0) + 1; if (P2.say) this.emit('say', P2.say); this.spawnGroup(P2.spawn, { alert: true }); boss.sh = Math.max(boss.sh, boss.shMax * (P2.sh ?? .6)); if (P2.wi != null) { boss.wi = P2.wi; boss.ai.burst = 0; } if (P2.go) { Object.assign(boss.pos, { x: P2.go[0], y: P2.go[1], z: P2.go[2] }); boss.ai.path = []; boss.ai.burst = 0; } this.emit('phase', { a: boss, n: this.ph }); }
    if (S.type === 'reach') { if (near && (!S.escort || this.actors.every(a => !a.civ || dist2(a.pos, me.pos) < 9))) this.nextStep(); }
    else if (S.type === 'clear') { const Q = S.late; if (Q && !s.late && left <= Q.left) { s.late = true; const q = Q.alt && this.cut.has(Q.alt.cut) ? Q.alt : Q; if (q.say) this.emit('say', q.say); this.spawnGroup(q.spawn, { alert: true }); } else if (!left) this.nextStep(); }
    else if (S.type === 'use' || S.type === 'multi') { /* 互動在 tickUse 處理 */ }
    else if (S.type === 'score') { s.next -= dt; const n = this.actors.filter(a => a.foe && a.alive).length; if (s.score >= S.goal) this.nextStep(); else if (n < Math.min(S.max, S.goal - s.score) && s.next <= 0) { s.next = 1.1; const q = S.from.map(p => [Math.hypot(p[0] - me.pos.x, p[2] - me.pos.z) + rnd(0, 14), p]).sort((a, b) => b[0] - a[0])[0][1]; this.spawnGroup([[S.pool[Math.random() * S.pool.length | 0], ...q]], { alert: true }); } }
    else if (S.type === 'hold') { s.near = near; if (near) s.prog += dt / S.time; const w = S.waves[s.wave]; if (w && s.prog >= w.at) { s.wave++; if (w.say) this.emit('say', w.say); this.spawnGroup(w.spawn, { alert: true }); } if (s.prog >= 1) { s.prog = 1; if (!left || S.leave) this.nextStep(); } }
  }
  /** 目前要去的位置：多個互動點時指最近的一個 */
  get goal() { const S = this.S; if (!S || this.over) return null; if (S.toward) return S.toward(this.me.pos) || S.at; if (S.type === 'multi') { let b = null, bd = 1e9; for (const p of this.st.pts) if (!p.done) { const d = Math.hypot(p.at[0] - this.me.pos.x, p.at[2] - this.me.pos.z); if (d < bd) { bd = d; b = p.at; } } return b; } if (this.st?.valves) { let b = null, bd = 1e9; for (const a of this.actors) if (a.foe?.still && a.alive) { const d = Math.hypot(a.pos.x - this.me.pos.x, a.pos.z - this.me.pos.z); if (d < bd) { bd = d; b = [a.pos.x, a.pos.y, a.pos.z]; } } return b; } return S.at || null; }
  /** 可以按住互動的東西：任務目標、多個目標點、場景開關。取最近的 */
  tickUse(dt) {
    const me = this.me, S = this.S, s = this.st, L = []; this.can = null; if (!S || !me.alive || this.over) return;
    const left = S.clear && this.actors.some(a => a.foe && a.alive && !a.calm && a.group === this.step);
    if (S.type === 'use' && !left) L.push({ o: s, at: S.at, r: S.r || 3, time: S.time || 1.2, verb: S.verb, end: () => this.nextStep() });
    if (S.type === 'multi') for (const p of s.pts) if (!p.done) L.push({ o: p, at: p.at, r: S.r || 2.4, time: S.time || 1.2, verb: S.verb, end: () => { p.done = true; if (S.any) { const k = S.pts[s.pts.indexOf(p)]; this.choices[S.any] = k.k; for (const i of this.items) if (i.when) i.on = !!i.when(this.choices); this.emit('picked', { key: S.any, k: k.k }); this.emit('switch2', { verb: S.verb, toast: k.toast, at: p.at }); if (k.say) this.emit('say', k.say); this.nextStep(); return; } if (S.free) this.addCiv(S.free[s.pts.indexOf(p)]); const n = s.pts.filter(q => q.done).length; this.emit('point', { p, n }); if (S.each?.[n - 1]) this.spawnGroup(S.each[n - 1], { alert: true }); if (S.sayEach?.[n - 1]) this.emit('say', S.sayEach[n - 1]); if (n === s.pts.length) this.nextStep(); } });
    for (const w of this.sw) if (this.swOn(w)) L.push({ o: w, at: w.at, r: w.r || 2, time: w.time || .8, verb: w.verb, end: () => { w.done = true; w.ds = this.step; if (w.off) this.cut.add(w.off); if (w.lit) this.lit.add(w.lit); if (w.pour) this.pours.push({ ...w.pour, t: 0 }); if (w.smoke) for (const [x, y, z] of w.smoke) { const c = { x, y: y + 1.25, z, r: w.smokeR || NADES.smoke.r, t: w.smokeT || NADES.smoke.time, age: 0 }; this.clouds.push(c); this.emit('smoke', c); } if (w.fx) this.effect(w); this.emit('switch2', w); if (w.say) this.emit('say', w.say); } });
    let b = null, bd = 1e9; for (const u of L) { const d = Math.hypot(me.pos.x - u.at[0], me.pos.z - u.at[2]); if (d < u.r && Math.abs(me.pos.y - u.at[1]) < 2.5 && d < bd) { bd = d; b = u; } }
    for (const u of L) if (u !== b) u.o.prog = Math.max(0, u.o.prog - dt); s.near = S.type === 'use' || S.type === 'multi' ? !!b && b.verb === S.verb : s.near;
    if (!this.using) this.useLock = false;   // 做完一件事要先放開，才不會接著誤觸下一個
    if (b) { if (this.using && !this.useLock) b.o.prog += dt / b.time; else b.o.prog = Math.max(0, b.o.prog - dt); if (b.o.prog >= 1) { b.o.prog = 0; this.useLock = true; b.end(); } else this.can = { verb: b.verb, prog: b.o.prog }; }
  }
  /** 電弧、列車：live 表示現在會傷人，warn 表示快要來了 */
  hazard(h) { if (h.off && this.cut.has(h.off) || h.lit && !this.lit.has(h.lit) || h.pt != null && (this.S?.type !== 'multi' || this.st.pts[h.pt]?.done) || this.mode === 'story' && (this.step >= (h.until ?? 99) || this.step < (h.from || 0))) return { live: false, dead: true }; const T = h.on + h.gap, t = (this.time + (h.ph || 0)) % T; return { live: t < h.on, warn: t > T - (h.warn ?? .6), t }; }
  tickHazards(dt) {
    for (const h of this.level.hazards || []) { if (!this.hazard(h).live) continue; for (const a of this.actors) if (a.alive && (!a.foe || h.foe && !a.inv && !a.foe.still) && !a.calm && !(a.zapT > 0) && a.pos.x > h.x0 - .25 && a.pos.x < h.x1 + .25 && a.pos.z > h.z0 - .25 && a.pos.z < h.z1 + .25 && a.pos.y < h.y1 && a.pos.y + 1.7 > h.y0) { a.zapT = .7; this.emit('zap', { a, h }); this.damage(a, a.foe ? a.foe.boss ? h.boss ?? h.foe : h.foe : h.dmg || 30, null); } }
    this.tickPours(dt); if (this.quiet) this.tickSeen(dt);
    for (const r of this.rings) { r.r += 9 * dt; if (r.hit || r.r < 1) continue; const me = this.me, d = Math.hypot(me.pos.x - r.x, me.pos.z - r.z); if (me.alive && Math.abs(d - r.r) < .45 && Math.abs(me.pos.y - r.y) < .42 && this.T.los({ x: r.x, y: r.y + .35, z: r.z }, { x: me.pos.x, y: me.pos.y + .35, z: me.pos.z })) { r.hit = true; this.emit('zap', { a: me }); this.damage(me, 34, r.a); } } this.rings = this.rings.filter(r => r.r < r.max && r.a.alive);
    const w = this.level.wind; if (w && this.step >= (w.from || 0) && this.step < (w.until ?? 99)) { const T = w.on + w.gap, t = this.time % T, on = t > w.gap; if (t > w.gap - 1.6 && !this.wind.warn) { this.wind.warn = true; this.emit('wind', 1); } if (!on && t < 1) this.wind.warn = false; this.wind.k += ((on ? 1 : 0) - this.wind.k) * Math.min(1, dt * 2.2); } else this.wind.k = 0;
  }
  /** 倒下來的鋼水：先傾倒 1.2 秒，落地時範圍內的敵人全倒，之後地面燙 6 秒 */
  tickPours(dt) {
    for (const p of this.pours) { p.t += dt; if (p.t < 1.2 || p.t > 7.2) continue; const first = !p.hit; p.hit = true; if (first) this.emit('pour', p);
      for (const a of this.actors) if (a.alive && !a.inv && !a.calm && (first || !(a.zapT > 0)) && a.pos.x > p.x0 && a.pos.x < p.x1 && a.pos.z > p.z0 && a.pos.z < p.z1 && a.pos.y < (first ? 5 : .6)) { a.zapT = .7; if (a.isMe) this.emit('zap', { a, h: p }); this.damage(a, a.foe ? first && !a.foe.boss ? 9999 : 40 : first ? 55 : 16, null); } }
  }
  /** 潛行：有人確定看到你、又沒在一秒內被解決，就算被發現 */
  tickSeen(dt) { if (this.seen) return; for (const a of this.actors) if (a.foe && a.alive && a.ai?.state === 'hunt' && (a.huntT = (a.huntT || 0) + dt) > 1) { this.seen = true; this.emit('seen', a); return; } }
  /** 場景開關現在能不能用：有步驟範圍，ex 相同的只能選一個 */
  swOn(w) { return !w.done && this.step >= (w.from || 0) && this.step < (w.until ?? 99) && !(w.ex && this.sw.some(q => q !== w && q.ex === w.ex && q.done)); }
  /** 關了燈：敵人看不遠 */
  get dim() { return this.sw.find(w => w.dim && w.done && this.step < (w.until ?? 99)); }
  /** 這個位置現在暗不暗：開關關掉的燈，或關卡裡還沒來電的區域 */
  darkAt(p) { const s = this.dim, z = this.level.darkZone, inn = b => p.x > b[0] && p.x < b[1] && p.z > b[2] && p.z < b[3]; return !!(s && inn(s.dim === true ? [12, 41, -99, 99] : s.dim) || this.mode === 'story' && z && this.step < z.until && inn(z.box)); }
  /** 敵人看得到多遠：目標站在暗處就看不遠 */
  sight(p) { return this.dim?.dim === true ? 15 : this.dim || this.level.darkZone ? this.darkAt(p) ? 13 : 62 : 62; }
  /** 下風處一步半就是懸空，而且沒有東西擋風 */
  brink(a) { const d = this.level.wind.dir, p = a.pos; return p.y - this.T.ground(p.x + d[0] * 1.5, p.z + d[1] * 1.5, p.y) > 3 && !this.T.blocked(p.x + d[0] * .7, p.y + .05, p.z + d[1] * .7) && this.exposed(a); }
  /** 開關的特殊效果 */
  effect(w) {
    const me = this.me, foes = this.actors.filter(a => a.foe && a.alive && !a.calm && !a.civ), boss = foes.find(a => a.foe.boss);
    if (w.fx === 'unshield') for (const a of foes) if (a.guard > 0) { a.guard = 0; this.emit('block', { a: me, t: a, broke: true }); }
    if (w.fx === 'song') for (const a of foes) { a.blind = Math.max(a.blind, a.foe.boss ? 4.5 : 7); this.emit('blind', { a, t: a.blind }); }
    if (w.fx === 'guard') { for (const a of this.actors) if (a.team === 1 && a.op && a.alive) { a.hp = a.hpMax; a.sh = a.shMax; a.abT = 0; } this.zones.push({ x: me.pos.x, y: me.pos.y, z: me.pos.z, r: 6, t: 12, team: 1 }); }
    if (w.fx === 'mark') { this.scanFor = { ...(this.scanFor || {}), 1: 14 }; this.scanFrom = { ...me.pos }; if (boss) { boss.sh = 0; boss.hitT = 0; boss.ai.burst = 0; boss.ai.dash = 8; } }
    if (w.fx === 'uncouple') this.uncouple(w.x);
    if (w.aid) this.emit('aid', { w, boss });
  }
  /** 車廂脫鉤：後面的車廂連同上面的敵人一起被甩開 */
  uncouple(x) {
    this.adrift = { x, t: 0, d: 0 }; this.nav.cx = x + 1; this.T.cut(x); this.gates(); for (const i of this.items) if (i.x < x) i.on = false;
    for (const a of this.actors) if (a.pos.x < x) { if (a.foe && !a.civ) { a.away = true; a.inv = true; a.group = -1; a.vel.x = a.vel.y = a.vel.z = 0; a.ai.burst = 0; } else if (a.ally) this.toMe(a); }
    for (const a of this.actors) if (a.ally && a.safe && a.safe[0] < x + 1) a.safe = [x + 2, 0, 0]; if (this.me.safe[0] < x + 1) this.me.safe = [x + 2, 0, 0]; this.emit('uncouple', this.adrift);
  }
  couple() { if (!this.adrift) return; this.adrift = null; this.nav.cx = undefined; this.T.uncut(); this.emit('uncouple', null); }
  /** 站在擋風的東西後面或室內就不會被吹動 */
  exposed(a) { const d = this.level.wind.dir, o = { x: a.pos.x, y: a.pos.y + .8, z: a.pos.z }; return this.T.ray(o, { x: -d[0], y: 0, z: -d[1] }, 3.2) >= 3.2 && this.T.ray(o, { x: 0, y: 1, z: 0 }, 9) >= 9; }
  retry() { this.pours = []; if (this.quiet && this.step < this.level.quiet) this.seen = false; for (const w of this.sw) if (w.done && w.from != null && !w.note && w.ds === this.step) { w.done = false; if (w.lit) this.lit.delete(w.lit); if (w.again) this.cut.delete(w.off); if (w.fx === 'uncouple') this.couple(); } this.rings = []; this.nades = []; this.shells = []; this.clouds = []; for (const a of this.actors.slice()) { if (a.civ && this.S?.free) this.remove(a); else if (a.civ) { Object.assign(a.pos, { x: this.cp[0], y: this.cp[1], z: this.cp[2] }); } else if (a.foe) this.remove(a); else if (a.ally && this.S?.ally) this.remove(a); else if (a.ally) { this.revive(a, this.cp || this.level.start); a.ai.hunter = false; } } this.items = this.items.filter(i => !i.drop); for (const i of this.items) if ((i.need == null || i.need >= this.step) && (!i.when || i.when(this.choices)) && !(this.adrift && i.x < this.adrift.x)) i.on = true; this.revive(this.me, this.cp || this.level.start); const sc = this.S?.type === 'score' ? this.st.score : 0; this.step--; this.nextStep(); this.st.score = sc; }
  revive(a, p) { Object.assign(a.pos, { x: p[0], y: p[1], z: p[2] }); a.yaw = p[3] || 0; a.pitch = 0; a.vel.x = a.vel.y = a.vel.z = 0; a.hp = a.hpMax; a.sh = a.shMax; a.alive = true; a.blind = 0; if (a.nades) a.nades = full(); a.protect = 2; a.abT = 0; a.dash = null; a.mantle = null; a.ws.forEach((s, i) => { s.ammo = this.wOf(a, i).mag; s.reload = 0; }); if (a.ai) Object.assign(a.ai, this.newAI({ alert: true })); this.emit('revive', a); }
  finish(team) { if (this.over) return; this.over = { win: team === 1, team }; this.emit('over', this.over); }

  /* ---------- 小隊對抗 ---------- */
  initTDM() {
    this.teams = [0, 0]; this.clock = TDM.time; this.items = (this.level.items || []).filter(i => i.type === 'med').map(i => ({ ...i, on: true })); const ids = Object.keys(OPS);
    for (let k = 0; k < TDM.size * 2 - 1; k++) { const team = k < TDM.size - 1 ? 1 : 2, b = this.addPlayer(OPS[ids[(k + 1) % 4]], team, [0, 0, 0]); b.name = OPS[ids[(k + 1) % 4]].name + (team === 2 ? '（敵）' : ''); b.ai = this.newAI({ alert: true }); b.wi = [0, 0, 1, 2][k % 4]; }
    for (const a of this.actors) this.revive(a, this.spawnFor(a));
  }
  spawnFor(a) { let best = null, bs = -1e9; for (const s of this.level.spawns) { let d = 99; for (const b of this.foesOf(a.team)) d = Math.min(d, Math.hypot(b.pos.x - s[0], b.pos.z - s[2])); let m = 99; for (const b of this.actors) if (b !== a && b.alive) m = Math.min(m, Math.hypot(b.pos.x - s[0], b.pos.z - s[2])); const q = Math.min(d, 45) + (s[4] === a.team ? 14 : 0) + (m < 2 ? -40 : 0) + rnd(0, 6); if (q > bs) { bs = q; best = s; } } return best; }

  /* ---------- 主迴圈 ---------- */
  update(dt, input) {
    if (this.over) { for (const a of this.actors) if (!a.alive) a.downT += dt; return; }
    this.acc = Math.min(this.acc + dt, .1); this.using = !!input.use;
    while (this.acc >= TICK) { this.acc -= TICK; this.tick(TICK, input); input.jump = input.reload = input.ability = false; input.sw = input.throw = null; }
  }
  tick(dt, input) {
    this.time += dt; this.stats.time += dt; this.aiTurn = 0;
    this.control(this.me, input, dt);
    const Z = this.adrift; if (Z) { Z.t += dt; Z.d += Math.min(20, Z.t * 3.2) * dt; }
    for (const a of this.actors.slice()) {
      if (a.away) { if (Z) a.pos.x -= Math.min(20, Z.t * 3.2) * dt; if (!Z || Z.t > 7) this.remove(a); continue; }
      this.timers(a, dt); if (a.ai && a.alive) this.think(a, dt); else if (!a.alive && !a.onGround) move(a, this.T, 0, 0, false, dt);
      if (a.ai && a.op && a.alive && a.abT <= 0 && a.ai.vis && Math.random() < dt * .25) this.ability(a);
      if (a.zapT > 0) a.zapT -= dt; if (a.onGround && a.alive && this.T.base < -5 && (a.safeT = (a.safeT || 0) - dt) <= 0) { a.safeT = .35; if (this.T.ground(a.pos.x, a.pos.z, a.pos.y, .3, 1.2) > this.T.base + 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([x, z]) => a.pos.y - this.T.ground(a.pos.x + x, a.pos.z + z, a.pos.y) < 1)) a.safe = [a.pos.x, a.pos.y, a.pos.z]; }
      // 掉出平台：玩家扣血後拉回剛才站的地方，敵人直接出局
      if (a.isMe && this.water > a.pos.y + .5) { const k = this.water > a.pos.y + 1.55; a.airT = k ? (a.airT || 0) + dt : 0; if (a.airT > 5) { a.airT = 4.4; this.damage(a, 9, null); } } if (a.pos.y < (this.level.fall ?? (this.T.base < -5 ? -14 : -10))) { if (a.civ) this.toMe(a); else if (a.isMe || a.ally) { Object.assign(a.pos, { x: a.safe[0], y: a.safe[1] + .05, z: a.safe[2] }); a.vel.x = a.vel.y = a.vel.z = 0; a.dash = a.mantle = null; if (a.alive && a.isMe) { this.emit('fell', a); a.sh = 0; a.hp = Math.max(1, a.hp - 30); a.hitT = 0; } } else if (a.alive) this.damage(a, 9999, a.blown ? this.me : null); }
      if (!a.alive && a.ally && a.downT > 8) this.revive(a, [this.me.pos.x, this.me.pos.y, this.me.pos.z, this.me.yaw]);
      if (!a.alive && a.foe && a.downT > 6) this.remove(a);
      if (!a.alive && this.mode === 'tdm' && a.downT > a.respawn) this.revive(a, this.spawnFor(a));
    }
    if (this.T.movers.length) this.tickMovers(); this.tickNades(dt); this.tickShells(dt); this.tickHazards(dt);
    if (this.pours.length) this.pours = this.pours.filter(p => p.t < 9.5); if (this.scanFor) for (const k in this.scanFor) this.scanFor[k] = Math.max(0, this.scanFor[k] - dt);
    for (const w of this.walls) w.t -= dt; if (this.walls.some(w => w.t <= 0)) { this.walls = this.walls.filter(w => w.t > 0); this.T.dynamic = this.walls.slice(); }
    for (const z of this.zones) { z.t -= dt; for (const a of this.actors) if (a.alive && a.team === z.team && Math.hypot(a.pos.x - z.x, a.pos.z - z.z) < z.r && Math.abs(a.pos.y - z.y) < 2) a.hp = Math.min(a.hpMax, a.hp + 14 * dt); } this.zones = this.zones.filter(z => z.t > 0);
    for (const i of this.items) {
      if (!i.on) { if (this.mode === 'tdm' && this.time > i.at) i.on = true; continue; }
      for (const a of this.actors) if (a.op && a.alive && Math.hypot(a.pos.x - i.x, a.pos.z - i.z) < 1.2 && Math.abs(a.pos.y - i.y) < 1.6) { if (i.type === 'med') { if (a.hp >= a.hpMax) continue; a.hp = Math.min(a.hpMax, a.hp + 40); } else if (!a.isMe) continue; i.on = false; i.at = this.time + 25; this.emit('pickup', { a, i }); break; }
    }
    if (this.mode === 'tdm') { this.clock -= dt; if (this.clock <= 0) this.finish(this.teams[0] === this.teams[1] ? 0 : this.teams[0] > this.teams[1] ? 1 : 2); } else { this.tickMission(dt); if (!this.over) this.tickUse(dt); }
  }
}
