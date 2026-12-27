// 開發測試用：自動玩家。用跟敵人一樣的找路，把關卡從頭打到尾（?test 時才會被載入）
import { dist2 } from './sim/geo.js';
export function makeBot(skill = .05) {
  let med = null, path = [], pt = 0, tgt = null, react = 0, k = 0, stuck = 0, lx = 0, lz = 0;
  return (W, i, dt) => {
    const me = W.me, S = W.S, e = W.eye(me); let yaw = me.yaw, pitch = 0, fire = false, goal = null;
    if (k++ % 8 === 0) { let best = null, bd = 60; for (const a of W.actors) if (a.team !== me.team && a.alive && !a.calm && !a.inv) { const d = dist2(a.pos, me.pos); if (d < bd && W.T.los(e, { x: a.pos.x, y: a.pos.y + 1.3, z: a.pos.z }, 1)) { bd = d; best = a; } } if (best !== tgt) { tgt = best; react = .3; } } react -= dt;
    if (tgt?.alive) { const x = tgt.pos.x - me.pos.x, z = tgt.pos.z - me.pos.z, d = Math.hypot(x, z); yaw = Math.atan2(-x, -z) + (Math.random() - .5) * skill; const w = W.wOf(me); pitch = Math.atan2(tgt.pos.y + 1.1 - e.y, d) + W.arcUp(w, d) + (Math.random() - .5) * skill * .6; fire = react < 0 && !(w.arc && (d < 3 || d > 45)); if (me.kit?.includes(5) && me.kit.length > 1) { const o = me.kit.find(k => k !== 5 && !W.locked.includes(k)), far = d > 8 && me.ws[5].ammo > 0; i.sw = null; if (me.wi === 5 ? !far : far && d > 10 && W.time > (me.botSw || 0)) { i.sw = me.wi === 5 ? o : 5; me.botSw = W.time + 6; } } }
    const foe = () => W.actors.filter(a => a.team !== me.team && a.alive && !a.calm).sort((a, b) => dist2(a.pos, me.pos) - dist2(b.pos, me.pos))[0]?.pos;
    const G = W.goal; if (G) goal = { x: G[0], y: G[1], z: G[2] }; if (!S || S.type === 'clear' || S.type === 'score' || (S.type === 'use' && S.clear && W.st.left) || (S.type === 'hold' && W.st.prog >= 1)) goal = foe();
    // 路上有鎖著的門就不去拿
    const open = i => { let p = me.pos; const P = W.nav.path(me.pos, i), z0 = P.at(-1); if (!z0 || Math.hypot(z0.x - i.x, z0.z - i.z) > 1.5) return false; for (const n of P) { for (let t = 0; t <= 1; t += .05) { const x = p.x + (n.x - p.x) * t, z = p.z + (n.z - p.z) * t; if (W.T.solid.some(g => x > g.x0 - .3 && x < g.x1 + .3 && z > g.z0 - .3 && z < g.z1 + .3)) return false; } p = n; } return true; };
    if (me.hp < 45) { const m = med?.on && W.items.includes(med) ? med : med = W.items.filter(i => i.on && i.type === 'med' && open(i)).sort((a, b) => dist2(a, me.pos) - dist2(b, me.pos))[0]; if (m && dist2(m, me.pos) < 40 && W.nav.path(me.pos, m).length) goal = m; }
    let mx = 0, mz = 0; if (goal && !(S?.type === 'hold' && W.st.near && me.hp >= 45 && W.st.prog < 1)) { if ((pt -= dt) <= 0) { pt = .5; path = W.nav.path(me.pos, goal); const e = path.at(-1); if (e && me.pos.y > goal.y + .8 && Math.hypot(e.x - me.pos.x, e.z - me.pos.z) < 1.5 && Math.hypot(e.x - goal.x, e.z - goal.z) > 2) path = []; } while (path.length && Math.hypot(path[0].x - me.pos.x, path[0].z - me.pos.z) < .5) path.shift(); const n = path[0] || goal, x = n.x - me.pos.x, z = n.z - me.pos.z, l = Math.hypot(x, z) || 1, stop = tgt && (!S || S.type === 'clear' || S.type === 'score') && dist2(tgt.pos, me.pos) < 14; if (!stop && l > .3) { if (!tgt) yaw = Math.atan2(-x, -z); const s = Math.sin(yaw), c = Math.cos(yaw); mx = (x * c - z * s) / l; mz = (-x * s - z * c) / l; } }
    if (S && W.can && W.can.verb === S.verb) mx = mz = 0;
    // 前面有會傷人的電弧或列車就先等
    if (W.level.hazards && (mx || mz)) { const s = Math.sin(yaw), c = Math.cos(yaw), wx = mx * c - mz * s, wz = -mx * s - mz * c, inn = (h, x, z) => x > h.x0 - .5 && x < h.x1 + .5 && z > h.z0 - .5 && z < h.z1 + .5; for (const h of W.level.hazards) { const q = W.hazard(h); if (q.dead || (!q.live && (h.gap + h.on - q.t) > 1.2)) continue; if (me.pos.y > h.y1 || me.pos.y + 1.7 < h.y0) continue; if (!inn(h, me.pos.x, me.pos.z) && (inn(h, me.pos.x + wx, me.pos.z + wz) || inn(h, me.pos.x + wx * 2, me.pos.z + wz * 2))) mx = mz = 0; } }
    if (tgt && !mx && !mz) mx = Math.sin(W.time * 2.2) > 0 ? 1 : -1;
    // 站在快要噴火或通電的地方：往最近的邊緣離開
    for (const h of W.level.hazards || []) { const p = me.pos; if (p.x < h.x0 - .6 || p.x > h.x1 + .6 || p.z < h.z0 - .6 || p.z > h.z1 + .6 || p.y > h.y1) continue; const q = W.hazard(h); if (q.dead || (!q.live && h.gap + h.on - q.t > 1)) continue; const e = [[p.x - h.x0, -1, 0], [h.x1 - p.x, 1, 0], [p.z - h.z0, 0, -1], [h.z1 - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0], s = Math.sin(yaw), c = Math.cos(yaw); mx = e[1] * c - e[2] * s; mz = -e[1] * s - e[2] * c; }
    for (const r of W.rings) { const d = Math.hypot(me.pos.x - r.x, me.pos.z - r.z) - r.r; if (d > 0 && d < 2.6 && me.onGround) i.jump = true; }
    return Object.assign(i, { mx, mz, yaw, pitch, fire, sprint: !tgt, use: !!W.can && !W.useLock, ability: false, ads: false });
  };
}
