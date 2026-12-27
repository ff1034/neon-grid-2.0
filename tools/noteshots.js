// 紀錄物件的擺放與近照工具（只給開發用）：網址用 ?test
// const N = await import('/tools/noteshots.js'); await N.go('ch01', [[x,y,z,看向x,y,z], …], '檔名'); N.pick(格, u, v) 回傳那個畫面位置打到的世界座標
import * as THREE from 'three';
const g = window.__NG2; window.errs ||= []; if (!window.__ce) { window.__ce = console.error; console.error = (...a) => { errs.push(a.map(String).join(' ').slice(0, 600)); __ce(...a); }; }
let V = [];
export async function load(id, step = 0) { window.__stop = true; if (g.W?.level.id === id && g.state === 'play') return; const L = g.PLAY.find(l => l.id === id); g.S.choices = {}; await g.story(L, step); for (let i = 0; i < 200 && !(g.state === 'play' && g.W?.level.id === id); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 1200)); }
const set = ([x, y, z, a, b, c], fov) => { const k = g.cam; k.position.set(x, y, z); k.up.set(0, 1, 0); k.lookAt(a, b, c); k.fov = fov; k.aspect = 16 / 9; k.updateProjectionMatrix(); k.updateMatrixWorld(); };
export async function go(id, L, name, fov = 60, W = 960) {
  await load(id); V = L; const H = W * 9 / 16 | 0, c = document.createElement('canvas'), n = L.length > 1 ? 2 : 1; c.width = W * n; c.height = H * Math.ceil(L.length / n); const x = c.getContext('2d'); g.R.setPixelRatio(1); g.R.setSize(W, H, false);
  L.forEach((p, i) => { set(p, fov); g.view.lt = 0; g.view.cam = g.cam; for (let k = 0; k < 6; k++) g.view.update(.05, g.cam.position, true); g.R.info.reset(); g.R.clear(); g.R.render(g.scene, g.cam); x.drawImage(g.R.domElement, (i % n) * W, (i / n | 0) * H, W, H); x.fillStyle = '#0f0'; x.font = '18px sans-serif'; x.fillText(id + ' #' + i, (i % n) * W + 6, (i / n | 0) * H + 20); });
  dispatchEvent(new Event('resize')); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); await fetch(`http://127.0.0.1:8899/${name}.jpg`, { method: 'POST', body: b, mode: 'no-cors' }); return errs;
}
const hits = (o, d, far) => { const r = new THREE.Raycaster(o, d, .01, far); r.camera = g.cam; const L = []; g.scene.traverse(m => { if (m.isMesh && !m.isSkinnedMesh && m.visible && !m.isInstancedMesh && m.material && !m.material.isShaderMaterial) { try { L.push(...r.intersectObject(m, false)); } catch (e) { } } }); return L.sort((a, b) => a.distance - b.distance); };
const f3 = v => [v.x, v.y, v.z].map(q => +q.toFixed(3));
export const pick = (i, u, v, fov = 60) => { set(V[i], fov); const d = new THREE.Vector3(u * 2 - 1, 1 - v * 2, .5).unproject(g.cam).sub(g.cam.position).normalize(), h = hits(g.cam.position.clone(), d, 60)[0]; return h ? [f3(h.point), h.face ? f3(h.face.normal) : 0] : null; };
export const down = (x, y, z, far = 3) => hits(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0), far).slice(0, 3).map(h => +h.point.y.toFixed(3));
/** 每則紀錄拍一張近照、一張站著看的樣子 */
export async function recs(id, name, W = 960) {
  await load(id); g.W.time = 5; const L = [], out = []; for (const s of g.W.sw.filter(s => s.rec)) { const [x, y, z, r] = s.m, a = Math.sin(r), b = Math.cos(r), wall = /wall|bed|tap|carve/.test(s.kind), tab = s.kind === 'tablet'; L.push(wall ? [x + a * .62, y + .08, z + b * .62, x, y, z] : tab ? [x + a * .6, y + .15, z + b * .6, x, y, z] : [x + a * .34 + b * .06, y + .46, z + b * .34 - a * .06, x, y, z], [x + a * 1.2 + b * .4, s.at[1] + 1.62, z + b * 1.2 - a * .4, x, y, z]); out.push([s.rec, down(x + a * .22, y + .6, z + b * .22, 1.2)]); }
  await go(id, L, name, 50, W); return JSON.stringify([errs, out]);
}
/** 真的走到旁邊按住 E，確認每一則都讀得到、存得進紀錄 */
export async function press(id) {
  await load(id); const W = g.W, out = []; for (const w of W.sw.filter(s => s.rec)) {
    const q = W.nav.nearest({ x: w.at[0], y: w.at[1], z: w.at[2] }); delete g.S.recs[w.rec]; Object.assign(W.me.pos, { x: q.x, y: q.y, z: q.z }); W.me.hp = 100; g.inp.i.yaw = Math.atan2(-(w.m[0] - q.x), -(w.m[2] - q.z)); g.inp.i.pitch = 0; g.frame(1 / 30); const can = W.can?.verb; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e' })); for (let i = 0; i < 40; i++) { W.me.hp = 100; g.frame(1 / 30); } dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE', key: 'e' })); g.frame(1 / 30);
    out.push([w.rec, can === w.verb ? 1 : can || '沒提示', !!g.S.recs[w.rec], +Math.hypot(q.x - w.m[0], q.z - w.m[2]).toFixed(2)].join()); } return out.join(' ') + ' ' + errs.length;
}
