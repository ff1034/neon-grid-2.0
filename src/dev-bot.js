// 開發測試用：自動玩家。用跟敵人一樣的找路，把關卡從頭打到尾（?test 時才會被載入）
import { dist2 } from './sim/geo.js';
export function makeBot(skill = .05) {
  let path = [], pt = 0, tgt = null, react = 0, k = 0, stuck = 0, lx = 0, lz = 0;
  return (W, i, dt) => {
    const me = W.me, S = W.S, e = W.eye(me); let yaw = me.yaw, pitch = 0, fire = false, goal = null;
    if (k++ % 8 === 0) { let best = null, bd = 60; for (const a of W.actors) if (a.team !== me.team && a.alive) { const d = dist2(a.pos, me.pos); if (d < bd && W.T.los(e, { x: a.pos.x, y: a.pos.y + 1.3, z: a.pos.z }, 1)) { bd = d; best = a; } } if (best !== tgt) { tgt = best; react = .3; } } react -= dt;
    if (tgt?.alive) { const x = tgt.pos.x - me.pos.x, z = tgt.pos.z - me.pos.z, d = Math.hypot(x, z); yaw = Math.atan2(-x, -z) + (Math.random() - .5) * skill; pitch = Math.atan2(tgt.pos.y + 1.1 - e.y, d) + (Math.random() - .5) * skill * .6; fire = react < 0; }
    const foe = () => W.actors.filter(a => a.team !== me.team && a.alive).sort((a, b) => dist2(a.pos, me.pos) - dist2(b.pos, me.pos))[0]?.pos;
    if (S?.at) goal = { x: S.at[0], y: S.at[1], z: S.at[2] }; if (!S || S.type === 'clear' || (S.type === 'hold' && W.st.prog >= 1)) goal = foe();
    if (me.hp < 45) { const m = W.items.filter(i => i.on && i.type === 'med').sort((a, b) => dist2(a, me.pos) - dist2(b, me.pos))[0]; if (m && dist2(m, me.pos) < 40) goal = m; }
    let mx = 0, mz = 0; if (goal && !(S?.type === 'hold' && W.st.near && me.hp >= 45 && W.st.prog < 1)) { if ((pt -= dt) <= 0) { pt = .5; path = W.nav.path(me.pos, goal); } while (path.length && Math.hypot(path[0].x - me.pos.x, path[0].z - me.pos.z) < .5) path.shift(); const n = path[0] || goal, x = n.x - me.pos.x, z = n.z - me.pos.z, l = Math.hypot(x, z) || 1, stop = tgt && (!S || S.type === 'clear') && dist2(tgt.pos, me.pos) < 14; if (!stop && l > .3) { if (!tgt) yaw = Math.atan2(-x, -z); const s = Math.sin(yaw), c = Math.cos(yaw); mx = (x * c - z * s) / l; mz = (-x * s - z * c) / l; } }
    if (tgt && !mx && !mz) mx = Math.sin(W.time * 2.2) > 0 ? 1 : -1;
    return Object.assign(i, { mx, mz, yaw, pitch, fire, sprint: !tgt, use: S?.type === 'use' && W.st.near, ability: false, ads: false });
  };
}
