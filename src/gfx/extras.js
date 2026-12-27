// 任務用的佈置：居民的提燈與指路牌、列車分離、關燈。機具模型在 mission.js
import * as THREE from 'three';
import { DIM } from './scenic.js';
import { lanterns, glassGeo, easel } from './mission.js';
const PI = Math.PI;

/** 手寫的瓦楞紙板：拆開的紙箱，留著摺痕、膠帶與原本的箱號，字是用刷子寫的 */
const boardTex = (t, s, c) => {
  const e = document.createElement('canvas'); e.width = 768; e.height = 480; const q = e.getContext('2d'); let k = t.length * 97 + 5; const R = () => (k = (k * 16807) % 2147483647) / 2147483647; q.fillStyle = '#9c7446'; q.fillRect(0, 0, 768, 480);
  for (let x = 0; x < 768; x += 5) { q.fillStyle = `rgba(${R() < .5 ? '60,38,16' : '225,185,130'},${.03 + R() * .05})`; q.fillRect(x, 0, 3, 480); } for (let i = 0; i < 500; i++) { q.fillStyle = `rgba(50,30,12,${R() * .16})`; q.fillRect(R() * 768, R() * 480, 1 + R() * 7, 1); } for (let i = 0; i < 7; i++) { const x = R() * 768, y = R() * 480, r = 30 + R() * 90, g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(50,30,14,.22)'); g.addColorStop(1, 'rgba(50,30,14,0)'); q.fillStyle = g; q.fillRect(0, 0, 768, 480); }
  q.fillStyle = 'rgba(40,24,10,.45)'; q.fillRect(0, 392, 768, 3); q.fillStyle = 'rgba(240,205,150,.35)'; q.fillRect(0, 396, 768, 2); q.fillStyle = 'rgba(190,160,110,.55)'; q.fillRect(636, 0, 60, 480); q.fillStyle = 'rgba(255,240,210,.14)'; q.fillRect(642, 0, 12, 480); q.fillStyle = 'rgba(40,26,14,.55)'; q.font = '700 24px "Chakra Petch",sans-serif'; q.fillText('NG-07  易碎  ↑', 24, 446);
  // 一筆一筆歪歪的字，邊緣有乾刷的缺口
  q.textAlign = 'center'; q.textBaseline = 'middle'; const put = (T, y, z, col, F) => { const n = T.length, d = Math.min(z * 1.02, 600 / n); [...T].forEach((h, i) => { q.save(); q.translate(320 + (i - (n - 1) / 2) * d + (R() - .5) * 6, y + (R() - .5) * z * .12); q.rotate((R() - .5) * .12); q.scale(1 + (R() - .5) * .08, 1 + (R() - .5) * .1); q.font = `900 ${Math.min(z, d)}px ${F}`; q.fillStyle = q.strokeStyle = col; q.lineWidth = z * .035; q.lineJoin = 'round'; q.strokeText(h, 0, 0); q.fillText(h, 0, 0); q.restore(); }); };
  const KAI = '"DFKai-SB","BiauKai","KaiTi","Noto Sans TC",sans-serif'; put(t, 150, 122, c, KAI); put(s, 296, 62, '#1c120a', KAI); q.strokeStyle = c; q.lineWidth = 9; q.lineCap = 'round'; q.beginPath(); q.moveTo(60, 228); q.bezierCurveTo(200, 216, 420, 240, 590, 222); q.stroke(); for (let i = 0; i < 260; i++) { q.fillStyle = 'rgba(156,116,70,.5)'; q.fillRect(R() * 620, 80 + R() * 250, 2 + R() * 16, 1 + R() * 1.5); }
  const x = new THREE.CanvasTexture(e); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
};
/** 居民放的提燈與手寫紙板。回傳要加進場景的東西 */
export function neighbours(L, view) {
  const g = new THREE.Group();
  if (L.lanterns) {
    const { g: o, light } = lanterns(view, L.lanterns); light.color.setRGB(3.2, 1.7, .55); g.add(o);
    const gl = new THREE.MeshStandardMaterial({ color: 0xffd8a0, transparent: true, opacity: .24, roughness: .06, metalness: .1, depthWrite: false, side: 2, emissive: 0xff9030, emissiveIntensity: .30 }), q = glassGeo();
    for (const [x, y, z] of L.lanterns) { const m = new THREE.Group(), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xffa040, blending: THREE.AdditiveBlending, transparent: true, opacity: .42, depthWrite: false })); h.position.y = .17; h.scale.setScalar(.7); const f = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: softTex(), color: 0xff9a40, blending: THREE.AdditiveBlending, transparent: true, opacity: .30, depthWrite: false })); f.position.y = .025; m.add(new THREE.Mesh(q, gl), h, f); m.position.set(x, y, z); g.add(m); }
    if (view.src && !view.lanternSrc) { view.lanternSrc = true; for (const [x, y, z] of L.lanterns) view.src.push({ x, y: y + .8, z, c: 0xffa858, k: 9 }); }
  }
  (L.guides || []).forEach(([x, y, z, a, t, s, c], i) => { const { g: o } = easel(view, boardTex(t, s, c || '#a02818'), i); o.position.set(x, y, z); o.rotation.y = a; g.add(o); });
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
