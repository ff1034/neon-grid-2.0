// 規則核心：角色、射擊、技能、敵人 AI、任務流程、小隊對抗。沒有畫面程式碼；發生的事用 emit(名稱, 資料) 通知外面
import { P, Terrain, Nav, move, clamp, wrap, dist2, aimDir } from './geo.js';
import { WEAPONS, OPS, FOES, DIFFS, TDM, NADES, dmgAt } from './data.js';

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

export class World {
  /** o: { level, mode: 'story' | 'tdm', diff, op, emit } */
  constructor(o) {
    this.o = o; this.level = o.level; this.mode = o.mode; this.D = DIFFS[o.diff] || DIFFS.normal; this.emit = o.emit || (() => { });
    this.T = new Terrain(o.level);
    if (!navCache.has(o.level)) navCache.set(o.level, new Nav(this.T)); this.nav = navCache.get(o.level); this.nav.T = this.T;
    this.actors = []; this.items = []; this.zones = []; this.walls = []; this.nades = []; this.clouds = []; this.smokeAt = 0; this.time = 0; this.acc = 0; this.ids = 1; this.scan = { t: 0, team: 0 };
    this.over = null; this.aiTurn = 0; this.stats = { shots: 0, hits: 0, heads: 0, downs: 0, deaths: 0, time: 0 };
    const s = o.level.start; this.me = this.addPlayer(OPS[o.op] || OPS.seven, 1, s, true);
    if (o.mode === 'tdm') this.initTDM(); else { this.items = (o.level.items || []).map(i => ({ ...i, on: true })); this.step = -1; this.nextStep(); }
  }
  base(team, pos) { return { id: this.ids++, team, pos: { x: pos[0], y: pos[1], z: pos[2] }, vel: { x: 0, y: 0, z: 0 }, yaw: pos[3] || 0, pitch: 0, onGround: true, alive: true, cd: 0, sw: 0, hitT: 99, wi: 0, spread: 0, abT: 0, fireT: 99, blind: 0 }; }
  addPlayer(op, team, pos, isMe = false) {
    const a = Object.assign(this.base(team, pos), { op, isMe, name: op.name, color: op.color, hpMax: op.hp, shMax: op.sh, hp: op.hp, sh: op.sh, speed: op.speed, ws: WEAPONS.map(w => ({ ammo: w.mag, reload: 0 })), score: 0, deaths: 0, protect: 0, nades: full(), nadeT: 0 });
    this.actors.push(a); this.emit('add', a); return a;
  }
  addFoe(kind, pos, opt = {}) {
    const f = FOES[kind], hp = Math.round(f.hp * this.D.foeHp);
    const a = Object.assign(this.base(2, pos), { foe: f, kind, name: f.name, color: f.color, hpMax: hp, hp, shMax: f.sh, sh: f.sh, speed: f.speed, wi: f.wi, ws: WEAPONS.map(w => ({ ammo: 99, reload: 0 })), ai: this.newAI(opt), group: opt.group, noMantle: true });
    this.actors.push(a); this.emit('add', a); return a;
  }
  newAI(o = {}) { return { state: o.alert ? 'hunt' : 'idle', home: null, path: [], pathT: rnd(0, .5), think: rnd(0, .3), seeT: 0, lost: 0, last: null, burst: 0, rest: rnd(.2, .8), aim: 0, ex: 0, ey: 0, side: Math.random() < .5 ? 1 : -1, sideT: 0, dash: 3, patrol: o.patrol, pi: 0, cover: 0 }; }
  remove(a) { const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); this.emit('remove', a); }
  eye(a) { return { x: a.pos.x, y: a.pos.y + P.eye, z: a.pos.z }; }
  foesOf(t) { return this.actors.filter(a => a.team !== t && a.alive); }

  /* ---------- 射擊 ---------- */
  trace(a, o, d, max) {
    const n = {}, tw = this.T.ray(o, d, max, n, a.team); let t = tw, hit = null, head = false;
    for (const b of this.actors) {
      if (b === a || !b.alive || b.team === a.team) continue;
      // 身體是直立圓柱（半徑 .38），頭是上方的球
      const ox = o.x - b.pos.x, oz = o.z - b.pos.z, A = d.x * d.x + d.z * d.z, B = ox * d.x + oz * d.z, C = ox * ox + oz * oz - .145, q = B * B - A * C;
      if (q >= 0 && A > 1e-9) { const k = (-B - Math.sqrt(q)) / A; if (k > 0 && k < t) { const y = o.y + d.y * k - b.pos.y; if (y > 0 && y < 1.52) { t = k; hit = b; head = false; } } }
      const hx = ox, hy = o.y - (b.pos.y + 1.66), hz = oz, hb = hx * d.x + hy * d.y + hz * d.z, hc = hx * hx + hy * hy + hz * hz - .036, hq = hb * hb - hc;
      if (hq >= 0) { const k = -hb - Math.sqrt(hq); if (k > 0 && k < t + .2) { t = Math.min(t, k); hit = b; head = true; } }
    }
    return { t, hit, head, n: hit ? null : n };
  }
  shoot(a, mul = 1, err = null) {
    const w = WEAPONS[a.wi], o = this.eye(a), sum = new Map(), ends = [];
    const sp = err != null ? err : w.spread * (a.ads ? .25 : 1) + w.move * Math.min(1, Math.hypot(a.vel.x, a.vel.z) / 6) * (a.ads ? .5 : 1) + a.spread;
    for (let i = 0; i < w.pellets; i++) {
      const an = w.pellets > 1 ? i * 2.4 : rnd(0, 6.28), rr = w.pellets > 1 ? sp * Math.sqrt((i + .3) / w.pellets) : sp * Math.sqrt(Math.random());
      const d = aimDir(a.yaw + Math.cos(an) * rr / Math.max(.3, Math.cos(a.pitch)), a.pitch + Math.sin(an) * rr), r = this.trace(a, o, d, w.range);
      ends.push({ x: o.x + d.x * r.t, y: o.y + d.y * r.t, z: o.z + d.z * r.t, hit: !!r.hit, n: r.n });
      if (r.hit) { const e = sum.get(r.hit) || { d: 0, head: false }; e.d += dmgAt(w, r.t) * (r.head ? w.head : 1) * mul; e.head ||= r.head; sum.set(r.hit, e); }
    }
    a.fireT = 0; a.protect = 0; if (!a.foe) a.spread = Math.min(.03, a.spread + .0035);
    this.emit('shot', { a, w, wi: a.wi, ends });
    if (a.isMe) { this.stats.shots++; if (sum.size) this.stats.hits++; }
    for (const b of this.actors) if (b.ai && b.team !== a.team && b.ai.state === 'idle' && dist2(a.pos, b.pos) < 28) this.alert(b, a.pos);
    for (const [t, e] of sum) this.damage(t, e.d, a, e.head);
  }
  damage(t, d, a, head = false) {
    if (!t.alive || t.protect > 0) { if (t.alive) this.emit('hit', { a, t, d: 0 }); return; }
    if (t.team === 1 && this.mode === 'story') d *= this.D.take;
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
    if (a && a.isMe) this.stats.downs++; if (t.isMe) this.stats.deaths++;
    if (this.mode === 'tdm') { if (a && !this.over) { a.score++; this.teams[a.team - 1]++; if (this.teams[a.team - 1] >= TDM.score) this.finish(a.team); } t.deaths++; t.respawn = TDM.respawn; }
    else if (t.foe && Math.random() < (t.foe.boss ? 1 : .4)) this.items.push({ type: 'med', x: t.pos.x, y: t.pos.y, z: t.pos.z, on: true, drop: true });
  }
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
    const w = WEAPONS[a.wi], st = a.ws[a.wi]; a.ads = !!i.ads && st.reload <= 0; a.sprint = !!i.sprint && i.mz > .5 && !i.fire && !a.ads && a.fireT > .25;
    let L = Math.hypot(i.mx, i.mz), k = L > 1 ? 1 / L : 1; const v = a.speed * (a.sprint ? 1.38 : 1) * (a.ads ? .62 : 1), s = Math.sin(a.yaw), c = Math.cos(a.yaw);
    let wx = (i.mx * c - i.mz * s) * k * v, wz = (-i.mx * s - i.mz * c) * k * v;
    if (a.dash) { wx = a.dash.x * 42; wz = a.dash.z * 42; a.vel.x = wx; a.vel.z = wz; a.dash.t -= dt; if (a.dash.t <= 0) { a.dash = null; a.vel.x *= .2; a.vel.z *= .2; } }
    move(a, this.T, wx, wz, i.jump, dt);
    if (i.sw != null && i.sw !== a.wi && WEAPONS[i.sw] && !(this.locked && this.locked.includes(i.sw))) { st.reload = 0; a.wi = i.sw; a.sw = .4; this.emit('switch', a); return; }
    if (i.ability) this.ability(a, i.mx, i.mz); if (i.throw) this.throwNade(a, i.throw);
    if (i.reload && st.ammo < w.mag && st.reload <= 0) { st.reload = w.reload; this.emit('reload', a); }
    if (i.fire && a.cd <= 0 && a.sw <= 0 && st.reload <= 0) {
      if (st.ammo > 0) { st.ammo--; a.cd = 1 / w.rate; this.shoot(a); }
      if (st.ammo <= 0 && st.reload <= 0) { st.reload = w.reload; this.emit('reload', a); }
    }
  }
  timers(a, dt) {
    a.cd -= dt; a.sw -= dt; a.hitT += dt; a.fireT += dt; a.blind = Math.max(0, a.blind - dt); if (a.nadeT > 0) a.nadeT -= dt; a.abT = Math.max(0, a.abT - dt); a.spread = Math.max(0, a.spread - dt * .045); if (a.protect > 0) a.protect -= dt;
    if (!a.alive) { a.downT += dt; return; }
    if (!a.foe) { const st = a.ws[a.wi]; if (st.reload > 0 && (st.reload -= dt) <= 0) { st.reload = 0; st.ammo = WEAPONS[a.wi].mag; } }
    if (a.shMax && a.hitT > REGEN_WAIT + (a.foe ? 3 : 0) && a.sh < a.shMax) a.sh = Math.min(a.shMax, a.sh + REGEN * dt);
  }

  /* ---------- AI（敵人與對戰機器人共用） ---------- */
  think(a, dt) {
    const I = a.ai, F = a.foe || { pref: a.wi === 1 ? 6 : a.wi === 2 ? 32 : 16, burst: [4, 8], rest: [.35, .9], skill: .9, dmg: 1, rate: 0, aimT: a.wi === 2 ? .5 : 0 }, D = this.D, e = this.eye(a);
    let mx = 0, mz = 0, face = null; I.think -= dt; I.pathT -= dt; I.sideT -= dt; I.cover -= dt; I.dash -= dt; I.rest -= dt;
    // 被閃到：看不見、不能開火，抱著頭亂晃
    if (a.blind > 0) { I.vis = false; I.target = null; I.seeT = 0; I.burst = 0; I.aim = 0; I.hide = null; a.dash = null; const w = this.time * 1.7 + a.id * 2; a.yaw = wrap(a.yaw + Math.sin(w * 1.3) * 1.8 * dt); a.pitch += (-.35 - a.pitch) * Math.min(1, dt * 5); const x = Math.sin(w) * a.speed * .28, z = Math.cos(w * .8) * a.speed * .28; const edge = a.pos.y > 1 && a.pos.y - this.T.ground(a.pos.x + x * .3, a.pos.z + z * .3, a.pos.y) > .9; move(a, this.T, edge ? 0 : x, edge ? 0 : z, false, dt); return; }
    if (I.think <= 0) {
      I.think = rnd(.14, .24); let best = null, bs = 1e9; const f = aimDir(a.yaw, 0);
      for (const t of this.actors) { if (t.team === a.team || !t.alive) continue; const d = dist2(t.pos, a.pos); if (d > 62) continue; const front = ((t.pos.x - a.pos.x) * f.x + (t.pos.z - a.pos.z) * f.z) / (d || 1);
        if (I.state === 'idle' && (front < .25 || d > (F.pref > 30 ? 50 : 30)) && d > 5) continue; if (!this.sees(e, { x: t.pos.x, y: t.pos.y + 1.3, z: t.pos.z }, a.team)) continue; if (d < bs) { bs = d; best = t; } }
      if (best) { if (I.target !== best) { I.seeT = 0; I.ex = rnd(-.09, .09); I.ey = rnd(-.04, .04); } I.target = best; I.vis = true; I.lost = 0; this.alert(a, best.pos); } else I.vis = false;
    }
    const t = I.target; if (t && !t.alive) { I.target = null; I.vis = false; }
    if (!I.vis) I.lost += dt;
    if (t && t.alive && I.vis) {
      I.seeT += dt; const dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z, d = Math.hypot(dx, dz) || .01; face = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(t.pos.y + 1.15 - e.y, d) };
      const err = .028 * F.skill * D.err * (1 + Math.min(1.2, Math.hypot(t.vel.x, t.vel.z) / 7)) * (I.seeT < 1.2 ? 1.8 : 1); I.ex += (rnd(-1, 1) * err - I.ex) * Math.min(1, dt * 5); I.ey += (rnd(-1, 1) * err * .6 - I.ey) * Math.min(1, dt * 5);
      // 站位：保持喜歡的距離，左右移動；剛受傷會往看不到你的地方躲
      if (I.sideT <= 0) { I.side = -I.side; I.sideT = rnd(.9, 2.4); }
      const fwd = d > F.pref * 1.25 ? 1 : d < F.pref * .6 ? -.8 : 0, sd = F.pref > 30 ? (I.sideT > 1.6 ? .5 : 0) : .7;
      if (fwd > 0 && d > 6) { const g = this.walkTo(a, t.pos, dt); mx = g.x + dz / d * I.side * .25; mz = g.z - dx / d * I.side * .25; } else { mx = dx / d * fwd + dz / d * I.side * sd; mz = dz / d * fwd - dx / d * I.side * sd; I.path = []; }
      if (I.cover > 0) { if (!I.hide) I.hide = this.findCover(a, t); if (I.hide) { const g = this.walkTo(a, I.hide, dt); mx = g.x; mz = g.z; } } else I.hide = null;
      if (F.dash && I.dash <= 0 && d < 16 && d > 4) { I.dash = F.dash; const s = I.side * .8; let x = dx / d + dz / d * s, z = dz / d - dx / d * s; const L = Math.hypot(x, z); a.dash = { x: x / L, z: z / L, t: .15 }; this.emit('ability', a); }
      if (a.nades && a.nadeT <= 0 && !I.burst && Math.random() < dt * .22) { const kind = a.hp < a.hpMax * .5 ? 'smoke' : d > 7 && d < 15 ? 'flash' : null; if (kind) this.throwNade(a, kind, face.yaw, kind === 'smoke' ? -.35 : clamp(.5 * Math.asin(Math.min(1, NG * d / THROW ** 2)) - .13 + (t.pos.y - a.pos.y) / d * .8, -.5, 1)); }
      // 開火：要有射擊名額（同時開火的敵人有上限）、有反應時間
      const ready = I.seeT > D.react + (F.boss ? 0 : .15) && Math.abs(wrap(face.yaw - a.yaw)) < .22;
      if (ready && I.rest <= 0 && I.burst <= 0 && this.token(a)) { I.burst = Math.round(rnd(F.burst[0], F.burst[1] + .49)); I.aim = F.aimT || 0; if (I.aim) this.emit('telegraph', { a, t: I.aim }); }
      if (I.burst > 0) {
        if (I.aim > 0) { I.aim -= dt; mx = mz = 0; if (I.aim > .25) { I.ex *= .9; I.ey *= .9; } }
        else if (a.cd <= 0) { const w = WEAPONS[a.wi]; if (!a.foe) { const st = a.ws[a.wi]; if (st.reload > 0) I.burst = 0; else { st.ammo--; if (st.ammo <= 0) st.reload = w.reload; } } if (I.burst > 0) { a.cd = 1 / (F.rate || w.rate); this.shoot(a, F.dmg, w.pellets > 1 ? w.spread * 1.15 : .006); if (--I.burst <= 0) I.rest = rnd(F.rest[0], F.rest[1]); } }
      }
    } else {
      I.burst = 0; I.aim = 0;
      // 對戰：沒有線索就往某個對手附近走，不會整場各走各的
      if (I.state === 'hunt' && a.op && (!I.last || I.lost > 5)) { const L = this.foesOf(a.team), q = L[Math.random() * L.length | 0]; if (q) { I.last = { x: q.pos.x + rnd(-6, 6), y: q.pos.y, z: q.pos.z + rnd(-6, 6) }; I.lost = 0; } }
      if (I.state === 'hunt' && I.last) { const g = this.walkTo(a, I.last, dt); mx = g.x; mz = g.z; if (g.done || I.lost > 7) { if (a.foe && this.mode === 'story' && I.hunter) I.last = { ...this.me.pos }; else { const n = this.nav.nodes[Math.random() * this.nav.nodes.length | 0], h = this.nav.nearest(a.pos); if (h && n.comp === h.comp && dist2(n, a.pos) < (a.foe ? 18 : 60)) { I.last = { x: n.x, y: n.y, z: n.z }; I.lost = 0; } } } }
      else if (I.patrol) { const q = I.patrol[I.pi % I.patrol.length], g = this.walkTo(a, { x: q[0], y: q[1], z: q[2] }, dt); mx = g.x * .4; mz = g.z * .4; if (g.done) I.pi++; }
      if (mx || mz) face = { yaw: Math.atan2(-mx, -mz), pitch: 0 };
    }
    if (face) { const r = (F.boss ? 7 : 4.6) * dt; a.yaw = wrap(a.yaw + clamp(wrap(face.yaw + (I.vis ? I.ex : 0) - a.yaw), -r, r)); a.pitch += clamp(face.pitch + (I.vis ? I.ey : 0) - a.pitch, -r, r); }
    for (const b of this.actors) if (b !== a && b.alive && b.team === a.team) { const x = a.pos.x - b.pos.x, z = a.pos.z - b.pos.z, d = Math.hypot(x, z); if (d < 1.3 && d > .01) { mx += x / d * .7; mz += z / d * .7; } }
    const L = Math.hypot(mx, mz), k = L > 1 ? 1 / L : 1; let wx = mx * k * a.speed, wz = mz * k * a.speed;
    if (a.dash) { wx = a.vel.x = a.dash.x * 38; wz = a.vel.z = a.dash.z * 38; if ((a.dash.t -= dt) <= 0) { a.dash = null; a.vel.x = a.vel.z = 0; } }
    // 不要自己走下高台
    else if (I.vis && a.pos.y > 1 && L > .1 && a.pos.y - this.T.ground(a.pos.x + wx / a.speed * .8, a.pos.z + wz / a.speed * .8, a.pos.y) > .9) { wx = wz = 0; I.sideT = 0; }
    move(a, this.T, wx, wz, false, dt);
    if (a.bumped && L > .3) { I.stuck = (I.stuck || 0) + dt; if (I.stuck > .5) { I.stuck = 0; I.path = []; I.pathT = 0; I.side = -I.side; } } else I.stuck = 0;
  }
  token(a) { if (a.foe?.boss || this.mode === 'tdm') return true; let n = 0; for (const b of this.actors) if (b !== a && b.ai && b.alive && b.foe && b.ai.burst > 0) n++; return n < this.D.tokens; }
  walkTo(a, p, dt) {
    const I = a.ai; if (I.pathT <= 0 && (!I.path.length || !I.pathTo || Math.hypot(I.pathTo.x - p.x, I.pathTo.z - p.z) > 2.5)) { I.pathT = rnd(.5, .9); if (this.aiTurn < 2) { this.aiTurn++; I.path = this.nav.path(a.pos, p); I.pathTo = { ...p }; } else I.pathT = .05; }
    while (I.path.length && Math.hypot(I.path[0].x - a.pos.x, I.path[0].z - a.pos.z) < .45) I.path.shift();
    if (!I.path.length) return { x: 0, z: 0, done: dist2(a.pos, p) < 2 || (I.pathTo && I.pathT > 0) }; const n = I.path[0], x = n.x - a.pos.x, z = n.z - a.pos.z, L = Math.hypot(x, z) || 1; return { x: x / L, z: z / L, done: false };
  }
  findCover(a, t) { const e = this.eye(t); let best = null, bd = 1e9; const h = this.nav.nearest(a.pos); if (!h) return null; for (let i = 0; i < 14; i++) { const n = this.nav.nearest({ x: a.pos.x + rnd(-8, 8), y: a.pos.y, z: a.pos.z + rnd(-8, 8) }, h.comp); if (!n || this.T.los(e, { x: n.x, y: n.y + 1.2, z: n.z })) continue; const d = dist2(n, a.pos); if (d < bd) { bd = d; best = { x: n.x, y: n.y, z: n.z }; } } return best; }

  /* ---------- 任務 ---------- */
  nextStep() {
    this.step++; const S = this.level.mission[this.step]; if (!S) { this.finish(1); return; }
    this.S = S; this.st = { t: 0, prog: 0, wave: 0, idle: 0 }; if (S.cp) this.cp = S.cp;
    this.emit('objective', S); if (S.say) this.emit('say', S.say); this.spawnGroup(S.spawn, S);
    if (this.mode === 'story') this.me.nades = full();
    if (S.unlock != null && this.locked) this.locked = this.locked.filter(x => x !== S.unlock);
  }
  spawnGroup(list, S) { for (const [kind, x, y, z, opt] of list || []) { const a = this.addFoe(kind, [x, y, z, rnd(-3, 3)], { ...(opt || {}), group: this.step, alert: S.alert || opt?.alert }); if (S.alert || opt?.alert) { a.ai.last = { ...this.me.pos }; a.ai.hunter = true; } else { const d = Math.atan2(-(this.me.pos.x - x), -(this.me.pos.z - z)); a.yaw = d + rnd(-.8, .8); } } }
  tickMission(dt) {
    const S = this.S, s = this.st, me = this.me; if (!S || this.over) return; s.t += dt; if (!me.alive) return;
    const left = this.actors.filter(a => a.foe && a.alive && a.group === this.step).length, near = S.at && Math.hypot(me.pos.x - S.at[0], me.pos.z - S.at[2]) < (S.r || 3) && Math.abs(me.pos.y - S.at[1]) < 2.5;
    s.left = left; s.idle += dt; if (S.hint && s.idle > 40) { s.idle = 0; this.emit('say', [S.hint]); }
    if (S.type === 'reach') { if (near) this.nextStep(); }
    else if (S.type === 'clear') { if (!left) this.nextStep(); }
    else if (S.type === 'use') { s.near = near && !(S.clear && left); if (s.near && this.using) { s.prog += dt / (S.time || 1.2); if (s.prog >= 1) this.nextStep(); } else s.prog = Math.max(0, s.prog - dt); }
    else if (S.type === 'hold') { s.near = near; if (near) s.prog += dt / S.time; const w = S.waves[s.wave]; if (w && s.prog >= w.at) { s.wave++; if (w.say) this.emit('say', w.say); this.spawnGroup(w.spawn, { alert: true }); } if (s.prog >= 1) { s.prog = 1; if (!left || S.leave) this.nextStep(); } }
  }
  retry() { this.nades = []; this.clouds = []; for (const a of this.actors.slice()) if (a.foe) this.remove(a); this.items = this.items.filter(i => !i.drop); for (const i of this.items) if (i.need == null || i.need >= this.step) i.on = true; this.revive(this.me, this.cp || this.level.start); this.step--; this.nextStep(); }
  revive(a, p) { Object.assign(a.pos, { x: p[0], y: p[1], z: p[2] }); a.yaw = p[3] || 0; a.pitch = 0; a.vel.x = a.vel.y = a.vel.z = 0; a.hp = a.hpMax; a.sh = a.shMax; a.alive = true; a.blind = 0; if (a.nades) a.nades = full(); a.protect = 2; a.abT = 0; a.dash = null; a.mantle = null; a.ws.forEach((s, i) => { s.ammo = WEAPONS[i].mag; s.reload = 0; }); if (a.ai) Object.assign(a.ai, this.newAI({ alert: true })); this.emit('revive', a); }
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
    for (const a of this.actors.slice()) {
      this.timers(a, dt); if (a.ai && a.alive) this.think(a, dt); else if (!a.alive && !a.onGround) move(a, this.T, 0, 0, false, dt);
      if (a.ai && a.op && a.alive && a.abT <= 0 && a.ai.vis && Math.random() < dt * .25) this.ability(a);
      if (a.pos.y < -10) this.damage(a, 999, null);
      if (!a.alive && a.foe && a.downT > 6) this.remove(a);
      if (!a.alive && this.mode === 'tdm' && a.downT > a.respawn) this.revive(a, this.spawnFor(a));
    }
    this.tickNades(dt);
    if (this.scanFor) for (const k in this.scanFor) this.scanFor[k] = Math.max(0, this.scanFor[k] - dt);
    for (const w of this.walls) w.t -= dt; if (this.walls.some(w => w.t <= 0)) { this.walls = this.walls.filter(w => w.t > 0); this.T.dynamic = this.walls.slice(); }
    for (const z of this.zones) { z.t -= dt; for (const a of this.actors) if (a.alive && a.team === z.team && Math.hypot(a.pos.x - z.x, a.pos.z - z.z) < z.r && Math.abs(a.pos.y - z.y) < 2) a.hp = Math.min(a.hpMax, a.hp + 14 * dt); } this.zones = this.zones.filter(z => z.t > 0);
    for (const i of this.items) {
      if (!i.on) { if (this.mode === 'tdm' && this.time > i.at) i.on = true; continue; }
      for (const a of this.actors) if (a.op && a.alive && Math.hypot(a.pos.x - i.x, a.pos.z - i.z) < 1.2 && Math.abs(a.pos.y - i.y) < 1.6) { if (i.type === 'med') { if (a.hp >= a.hpMax) continue; a.hp = Math.min(a.hpMax, a.hp + 40); } else if (!a.isMe) continue; i.on = false; i.at = this.time + 25; this.emit('pickup', { a, i }); break; }
    }
    if (this.mode === 'tdm') { this.clock -= dt; if (this.clock <= 0) this.finish(this.teams[0] === this.teams[1] ? 0 : this.teams[0] > this.teams[1] ? 1 : 2); } else this.tickMission(dt);
  }
}
