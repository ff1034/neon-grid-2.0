// 隨機亂走、衝刺、跳、翻越，確認不會卡死：每個隨機玩家最後都要還能移動
import { Terrain, move } from '../src/sim/geo.js';
const L = (await import(`../src/levels/${process.argv[2] || 'ch01'}.js`)).default, SP = L.spawns || [L.start, ...L.mission.flatMap(m => [m.cp, ...(m.spawn || []).map(q => q.slice(1))]).filter(Boolean)];
const T = new Terrain(L); let stuck = 0, inside = 0; const N = 3000;
for (let i = 0; i < N; i++) {
  const s = SP[i % SP.length], a = { pos: { x: s[0], y: s[1], z: s[2] }, vel: { x: 0, y: 0, z: 0 }, onGround: true }; let an = Math.random() * 6.28;
  for (let k = 0; k < 900; k++) { if (Math.random() < .02) an += (Math.random() - .5) * 3; const dash = k % 200 < 10, v = dash ? 42 : 7; if (dash) { a.vel.x = Math.cos(an) * v; a.vel.z = Math.sin(an) * v; } move(a, T, Math.cos(an) * v, Math.sin(an) * v, Math.random() < .02, 1 / 60); }
  if (!a.mantle && T.blocked(a.pos.x, a.pos.y, a.pos.z)) { inside++; if (inside < 6) console.log('INSIDE', a.pos); }
  let ok = false; for (let q = 0; q < 8 && !ok; q++) { const b = { pos: { ...a.pos }, vel: { x: 0, y: 0, z: 0 }, onGround: a.onGround }; for (let k = 0; k < 40; k++) move(b, T, Math.cos(q * .785) * 6, Math.sin(q * .785) * 6, false, 1 / 60); ok = Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z) > 1; }
  if (!ok) { stuck++; if (stuck < 6) console.log('STUCK', a.pos); }
}
console.log(L.id, 'stuck', stuck, 'inside', inside, '/', N);
