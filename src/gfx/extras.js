// 任務用的小機械與佈置：抽水機組、舞台煙霧機、脫鉤把手、居民的提燈與指路牌、列車分離
import * as THREE from 'three';
import { DIM } from './scenic.js';
const PI = Math.PI;

/** 抽水機組：馬達、泵殼、管子接進牆面，前面是啟動箱 */
export const pumpParts = (part, bx, cy, to, sp) => {
  const P = [part(bx(1.7, .12, .8), 0, .06, 0, 0x2a2f34), part(cy(.24, .62, 20), -.42, .46, 0, 0x2f6a78, 0, 0, PI / 2), part(cy(.26, .05, 20), -.13, .46, 0, 0x8a949a, 0, 0, PI / 2), part(cy(.20, .10, 20), -.78, .46, 0, 0x3a434b, 0, 0, PI / 2), part(cy(.05, .3, 10), 0, .46, 0, 0xb8c0c6, 0, 0, PI / 2), part(cy(.34, .24, 24), .30, .48, 0, 0x4a5a62, 0, 0, PI / 2), part(cy(.13, .34, 16), .56, .48, 0, 0x7f98a6, 0, 0, PI / 2),
    part(cy(.11, .85, 16), .30, 1.12, 0, 0x7f98a6), part(cy(.17, .05, 16), .30, .84, 0, 0x4a5a62), part(cy(.17, .05, 16), .30, 1.5, 0, 0x4a5a62), part(sp(.12), .30, 1.62, 0, 0x7f98a6), part(cy(.11, .42, 16), .30, 1.62, -.21, 0x7f98a6, PI / 2), part(cy(.19, .06, 18), .30, 1.62, -.38, 0x4a5a62, PI / 2), part(cy(.11, .42, 16), .68, .48, -.21, 0x7f98a6, PI / 2), part(sp(.12), .68, .48, 0, 0x7f98a6), part(cy(.19, .06, 18), .68, .48, -.38, 0x4a5a62, PI / 2),
    part(cy(.02, .16, 8), .30, 1.2, .13, 0x22262b, PI / 2), part(to(.14, .022, 20), .30, 1.2, .21, 0xb03028), part(bx(.26, .02, .02), .30, 1.2, .21, 0xb03028),
    part(bx(.06, 1.15, .06), -.5, .62, .30, 0x4a5259), part(bx(.52, .5, .16), -.5, 1.36, .30, 0xc9981c), part(bx(.42, .4, .02), -.5, 1.36, .39, 0x22262b), part(cy(.045, .05, 14), -.38, 1.26, .41, 0x2aa050, PI / 2), part(cy(.045, .05, 14), -.52, 1.26, .41, 0xc02818, PI / 2), part(cy(.018, .8, 8), -.5, .72, .14, 0x22262b)];
  for (let i = 0; i < 7; i++) P.push(part(bx(.03, .5, .5), -.68 + i * .085, .46, 0, 0x2a5c68)); for (const s of [1, -1]) P.push(part(bx(.12, .2, .5), s * .36 - .06, .2, 0, 0x3a434b)); for (const a of [-1, 1]) for (const b of [-1, 1]) P.push(part(cy(.03, .03, 8), a * .77, .135, b * .33, 0x9aa3ab));
  return [P, [part(bx(.30, .09, .01), -.5, 1.46, .402, 0xffffff), part(cy(.03, .02, 12), -.64, 1.26, .402, 0xffffff, PI / 2)]];
};
/** 舞台煙霧機：地上的鐵箱，前面噴嘴，後面油壺與把手 */
export const fogParts = (part, bx, cy, to) => [[part(bx(.42, .26, .62), 0, .17, 0, 0x23272b), part(bx(.44, .03, .64), 0, .31, 0, 0x3a4046), part(cy(.075, .12, 18), 0, .18, .36, 0x8a949a, PI / 2), part(cy(.05, .02, 18), 0, .18, .425, 0x101214, PI / 2), part(bx(.30, .02, .04), 0, .40, .12, 0x9aa3ab), part(bx(.30, .02, .04), 0, .40, -.12, 0x9aa3ab), part(bx(.03, .1, .28), .15, .36, 0, 0x9aa3ab), part(bx(.03, .1, .28), -.15, .36, 0, 0x9aa3ab), part(cy(.07, .22, 14), 0, .20, -.38, 0xd8dcd0), part(cy(.03, .04, 10), 0, .33, -.38, 0x22262b), ...[-1, 1].flatMap(a => [-1, 1].map(b => part(cy(.03, .04, 8), a * .16, .02, b * .24, 0x101214))), ...[0, 1, 2, 3].map(i => part(bx(.005, .02, .3), .212, .12 + i * .04, 0, 0x0c0e10))], [part(bx(.06, .03, .005), .10, .24, .313, 0xffffff)]];
/** 車廂脫鉤把手：牆上的紅色緊急箱，黃黑框、T 形把手、導管 */
export const handleParts = (part, bx, cy) => { const P = [part(bx(.52, .74, .10), 0, 1.25, .05, 0xc9981c), part(bx(.44, .66, .04), 0, 1.25, .10, 0x8a2018), part(bx(.36, .12, .02), 0, 1.50, .125, 0xf0ece0), part(bx(.28, .02, .022), 0, 1.52, .126, 0x22262b), part(bx(.20, .02, .022), 0, 1.485, .126, 0x22262b), part(cy(.05, .06, 14), 0, 1.18, .14, 0x3a434b, PI / 2), part(cy(.022, .12, 10), 0, 1.18, .20, 0xb8c0c6, PI / 2), part(cy(.032, .30, 12), 0, 1.18, .26, 0xf0c020, 0, 0, PI / 2), part(cy(.03, 1.0, 10), .16, 2.1, .04, 0x4a5259), part(cy(.03, .9, 10), -.12, .44, .04, 0x4a5259)]; for (let i = 0; i < 6; i++) P.push(part(bx(.06, .02, .102), -.22 + i * .088, .885, .051, 0x17191b, 0, 0, .7), part(bx(.06, .02, .102), -.22 + i * .088, 1.615, .051, 0x17191b, 0, 0, .7)); return [P, [part(cy(.028, .02, 14), .15, 1.36, .128, 0xffffff, PI / 2)]]; };

/** 防風提燈：鐵底座、玻璃罩、提把 */
const lampParts = (part, bx, cy, to) => [[part(cy(.11, .07, 16, .13), 0, .035, 0, 0x7a3a26), part(cy(.05, .05, 14), 0, .09, 0, 0x8a949a), part(cy(.075, .05, 14, .05), 0, .33, 0, 0x7a3a26), part(cy(.04, .05, 12), 0, .38, 0, 0x59463a), ...[0, 1, 2, 3].map(i => part(bx(.012, .22, .012), Math.cos(i * PI / 2) * .085, .21, Math.sin(i * PI / 2) * .085, 0x59463a)), part(to(.11, .008, 20), 0, .40, 0, 0x8a949a)], [part(cy(.022, .10, 10, .008), 0, .18, 0, 0xffffff)]];
const boardTex = (t, s, c) => { const e = document.createElement('canvas'); e.width = 512; e.height = 320; const q = e.getContext('2d'); q.fillStyle = '#b99464'; q.fillRect(0, 0, 512, 320); for (let i = 0; i < 60; i++) { q.fillStyle = `rgba(${i % 2 ? '70,45,20' : '235,205,160'},${.03 + Math.random() * .05})`; q.fillRect(0, Math.random() * 320, 512, 1 + Math.random() * 4); } q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = c; q.save(); q.translate(256, 118); q.rotate(-.02); q.font = '900 82px "Noto Sans TC",sans-serif'; q.fillText(t, 0, 0, 470); q.restore(); q.fillStyle = '#2a1c10'; q.font = '700 46px "Noto Sans TC",sans-serif'; q.fillText(s, 256, 232, 470); const x = new THREE.CanvasTexture(e); x.colorSpace = THREE.SRGBColorSpace; return x; };
/** 居民放的提燈與手寫紙板。回傳要加進場景的東西 */
export function neighbours(L, view, H) {
  const g = new THREE.Group(), { part, bx, cy, to, model } = H;
  if (L.lanterns) {
    const [P, F] = lampParts(part, bx, cy, to), src = model(P, F, 0xffb050), gl = new THREE.MeshStandardMaterial({ color: 0xffd8a0, transparent: true, opacity: .28, roughness: .1, depthWrite: false, emissive: 0xff9030, emissiveIntensity: .35 }), q = new THREE.CylinderGeometry(.07, .08, .21, 16, 1, true).translate(0, .21, 0), tex = view.haloTex || null;
    for (const [x, y, z] of L.lanterns) { const m = src.clone(), a = new THREE.Mesh(q, gl), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffa040, blending: THREE.AdditiveBlending, transparent: true, opacity: .55, depthWrite: false })); h.position.y = .2; h.scale.setScalar(.9); const f = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xff9a40, blending: THREE.AdditiveBlending, transparent: true, opacity: .30, depthWrite: false })); f.position.y = .025; m.add(a, h, f); m.position.set(x, y, z); m.rotation.y = x * 3 + z; g.add(m); }
    if (view.src && !view.lanternSrc) { view.lanternSrc = true; for (const [x, y, z] of L.lanterns) view.src.push({ x, y: y + .8, z, c: 0xffa858, k: 9 }); }
  }
  for (const [x, y, z, a, t, s, c] of L.guides || []) { const o = model([part(bx(1.24, .80, .03), 0, 1.0, 0, 0x9a7448), part(bx(.05, 1.5, .05), -.5, .74, -.05, 0x6a4a30, .06), part(bx(.05, 1.5, .05), .5, .74, -.05, 0x6a4a30, .06), part(bx(1.05, .05, .05), 0, .35, -.03, 0x6a4a30), part(bx(.05, 1.05, .05), 0, .5, -.34, 0x6a4a30, .5)], [], 0), b = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .75), new THREE.MeshStandardMaterial({ map: boardTex(t, s, c || '#a02818'), roughness: .9 })); b.position.set(0, 1.0, .018); o.add(b); o.position.set(x, y, z); o.rotation.y = a; g.add(o); }
  return g;
}
let soft = null; const softTex = () => soft ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

/* ---------- 列車分離 ---------- */
/** 把跨在 x 兩邊的模型切成兩半；回傳 x 以西那一半 */
function halve(m, x) {
  const g = m.geometry, p = g.attributes.position, I = g.index ? g.index.array : Uint32Array.from({ length: p.count }, (_, i) => i), A = [], B = []; for (let i = 0; i < I.length; i += 3) { const c = (p.getX(I[i]) + p.getX(I[i + 1]) + p.getX(I[i + 2])) / 3; (c < x ? A : B).push(I[i], I[i + 1], I[i + 2]); }
  if (!A.length || !B.length) return A.length ? m : null; const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(A); g.setIndex(B); const o = new THREE.Mesh(h, m.material); o.castShadow = m.castShadow; o.receiveShadow = m.receiveShadow; o.frustumCulled = false; o.name = m.name; m.parent.add(o); return o;
}
/** 第一次脫鉤時分好哪些東西屬於後面的車廂 */
export function splitTrain(view, x) {
  if (view.rear) return view.rear; view.g.updateMatrixWorld(true); const L = [], box = new THREE.Box3();
  for (const o of view.g.children.slice()) {
    if (o.isLight || o.isPoints || o.isInstancedMesh) continue; if (o.isSprite) { if (o.position.x < x && o.position.x > -85 && Math.abs(o.position.z) < 6 && o.position.y < 8) L.push(o); continue; }
    if (o.isMesh && o.material.isShaderMaterial && !o.userData.car) continue; box.setFromObject(o); if (box.isEmpty() || box.min.x < -85 || box.max.x > 95 || box.min.z < -9 || box.max.z > 9) continue;
    if (box.max.x <= x + .6) L.push(o); else if (o.isMesh && box.min.x < x - .4) { const h = halve(o, x - .15); if (h) L.push(h); }
  }
  return view.rear = L.map(o => [o, o.position.x]);
}

/** 關燈：範圍 [x0, x1, z0, z1] 裡、高過頭頂的燈條會跟著熄掉 */
export function roomDim(view, [x0, x1, z0, z1]) {
  const m = view.mats?.neon?.mat, f = v => v.toFixed(2); if (!m || view.setDim) return;
  m.userData.dim = 0; m.customProgramCacheKey = () => 'roomdim'; m.onBeforeCompile = s => { s.uniforms.dm = DIM; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDp=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float dm;varying vec3 vDp;').replace('#include <color_fragment>', `#include <color_fragment>\nif(vDp.x>${f(x0)}&&vDp.x<${f(x1)}&&vDp.z>${f(z0)}&&vDp.z<${f(z1)}&&vDp.y>1.9)diffuseColor.rgb*=1.-dm*.95;`); }; m.needsUpdate = true;
  view.dimRoom = [x0, x1]; view.setDim = k => { DIM.value = k; view.dk = k; for (const o of view.dimGlow || []) if (o.x > x0 && o.x < x1) o.m.opacity = o.o * (1 - k); };
}
