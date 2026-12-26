// 無畫面通關測試：node tools/playtest.mjs ch02 normal 4   （每次跑一章一個難度；要測多組就同時開幾個）
import { World } from '../src/sim/world.js'; import { makeBot } from '../src/dev-bot.js';
const [id = 'ch01', diff = 'normal', N = 4, verbose] = process.argv.slice(2), L = (await import(`../src/levels/${id}.js`)).default, R = [], end = Date.now() + 55000;
for (let i = 0; i < +N && Date.now() < end; i++) {
  let pend = null, deaths = 0, falls = 0, zaps = 0, at = []; const w = new World({ level: L, mode: 'story', diff, op: 'seven', emit(n, d) { if (n === 'fell') falls++; if (n === 'zap') zaps++; if (n === 'choice') queueMicrotask(() => 0), pend = d; if (n === 'objective') at.push(Math.round(w0?.time || 0)); } }); var w0 = w; const bot = makeBot({ story: .09, normal: .06, hard: .045 }[diff]), inp = { mx: 0, mz: 0, yaw: w.me.yaw, pitch: 0 }, st = {};
  for (let k = 0; k < 60 * 60 * 14 && !w.over; k++) { if (!w.me.alive) { deaths++; st[w.step] = (st[w.step] || 0) + 1; if (deaths > 25) break; w.retry(); continue; } if (pend) { const o = pend.opts.filter(q => !q.need); pend = null; w.pick(o[(i + (process.pid % 3)) % o.length].k); continue; } bot(w, inp, 1 / 60); w.update(1 / 60, inp); }
  R.push(!!w.over?.win); console.log(id, diff, w.over?.win ? '通關' : `卡在 ${w.step}`, '分', (w.time / 60).toFixed(1), '倒下', deaths, JSON.stringify(st), '墜落', falls, '電到', zaps, w.over ? '' : JSON.stringify({ me: Object.values(w.me.pos).map(v => +v.toFixed(1)), goal: w.goal, left: w.actors.filter(a => a.foe && a.alive && !a.calm).map(a => [a.kind, a.pos.x | 0, a.pos.y | 0, a.pos.z | 0]) }), verbose ? at.join() : ''); w0 = null;
}
console.log('==', id, diff, R.filter(Boolean).length + '/' + R.length);
