// 測試頁的拼圖工具（只給開發用）：在真正遊玩的畫面裡拍照。網址用 ?test（不要加 tour）
// const { play } = await import('/tools/playshots.js'); await play('ch06', 2); await shots('名字', [['標題', [x,y,z, 看向x,y,z], (W) => {}, 秒數]])
const g = window.__NG2; window.errs = []; const ce = console.error; console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 600)); ce(...a); };
export async function play(id, step, choices) { window.__stop = true; const L = (await import(`/src/levels/${id}.js`)).default; g.S.choices = choices || {}; await g.story(L, step); for (let i = 0; i < 150 && !(g.state === 'play' && g.W?.level.id === L.id && g.W.S); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 1500)); return [g.state, g.W.step, g.W.S.title]; }
const look = ([x, y, z, a, b, c]) => { const W = g.W, d = Math.hypot(a - x, c - z); Object.assign(W.me.pos, { x, y, z }); W.me.vel.x = W.me.vel.y = W.me.vel.z = 0; g.inp.i.yaw = Math.atan2(-(a - x), -(c - z)); g.inp.i.pitch = Math.atan2(b - y - 1.62, d); };
export async function shots(name, L, port = 8899) {
  const c = document.createElement('canvas'), R = Math.ceil(L.length / 2); c.width = 1920; c.height = R * 540; const x = c.getContext('2d');
  L.forEach(([t, p, fn, sec = 0], i) => { look(p); fn?.(g.W); for (let k = 0; k < sec * 30 + 4; k++) { if (fn?.each) fn.each(g.W); look(p); g.W.me.hp = 100; g.W.me.alive = true; g.view.lt = 0; g.R.setPixelRatio(1); g.frame(1 / 30); } x.drawImage(g.R.domElement, (i % 2) * 960, (i >> 1) * 540, 960, 540); x.fillStyle = 'rgba(0,0,0,.6)'; x.font = '700 22px sans-serif'; x.fillRect((i % 2) * 960, (i >> 1) * 540, x.measureText(t).width + 20, 34); x.fillStyle = '#fff'; x.fillText(t, (i % 2) * 960 + 10, (i >> 1) * 540 + 25); });
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)); await fetch(`http://127.0.0.1:${port}/${name}.jpg`, { method: 'POST', body: b, mode: 'no-cors' }); return [errs, g.W.step];
}
/** 等到噴火口或電弧正在作用的時刻 */
export const live = i => W => { const h = W.level.hazards[i]; for (let k = 0; k < 900; k++) { const q = W.hazard(h); if (q.live && q.t > .4 && q.t < .7) return; W.time += 1 / 60; } };
