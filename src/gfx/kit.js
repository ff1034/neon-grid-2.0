// 場景零件工具：把倒角方塊、圓柱、管線、貼花直接累積到少數幾個大網格裡（依區域切開，畫面外的不畫）
import * as THREE from 'three';
import { atlas2 } from './atlas2.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = new THREE.Color(), nm = new THREE.Matrix3(), p = V(), n = V();
export const ZONES = [-34, -3, 46];

/** 倒角方塊：每面 4 個點、法線朝面外，邊條用相鄰面的點接起來，看起來像圓角 */
const boxCache = new Map();
function bevelBox(w, h, d, b) {
  const k = [w, h, d, b].map(v => v.toFixed(3)).join(); let G = boxCache.get(k); if (G) return G; const P = [], N = [], I = [], id = {}, H = [w / 2, h / 2, d / 2];
  for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const u = (a + 1) % 3, v = (a + 2) % 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = [0, 0, 0], m = [0, 0, 0]; q[a] = s * H[a]; q[u] = i * (H[u] - b); q[v] = j * (H[v] - b); m[a] = s; const c = [0, 0, 0]; c[a] = s; c[u] = i; c[v] = j; id[a + '|' + c.join()] = P.length / 3; P.push(...q); N.push(...m); } const o = P.length / 3 - 4; I.push(...(s > 0 ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2])); }
  if (b > 0) { const tri = (a, c, e) => { const A = V().fromArray(P, a * 3), B = V().fromArray(P, c * 3), D = V().fromArray(P, e * 3), f = B.clone().sub(A).cross(D.clone().sub(A)), m = A.clone().add(B).add(D); I.push(...(f.dot(m) > 0 ? [a, c, e] : [a, e, c])); };
    for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3; for (const i of [1, -1]) for (const j of [1, -1]) { const g = (ax, s) => { const c = [0, 0, 0]; c[a] = s; c[u] = i; c[v] = j; return id[ax + '|' + c.join()]; }; tri(g(u, 1), g(u, -1), g(v, 1)); tri(g(v, 1), g(u, -1), g(v, -1)); } } for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) { const c = [x, y, z].join(); tri(id['0|' + c], id['1|' + c], id['2|' + c]); } }
  G = { P, N, I }; if (boxCache.size < 600) boxCache.set(k, G); return G;
}
const raw = g => ({ P: g.attributes.position.array, N: g.attributes.normal.array, I: g.index ? g.index.array : Array.from({ length: g.attributes.position.count }, (_, i) => i) });

export class Kit {
  constructor(mats, hi, zones) { this.M = mats; this.hi = hi; this.b = {}; this.m = new THREE.Matrix4(); this.l = new THREE.Matrix4(); this.w = new THREE.Matrix4(); this.e = new THREE.Euler(); this.q = new THREE.Quaternion(); this.cast = true; this.z = 0; this.Z = zones || ZONES; }
  /** 接下來的零件都以這裡為原點 */
  at(x, y, z, ry = 0) { this.m.makeRotationY(ry).setPosition(x, y, z); this.z = this.Z.findIndex(v => x < v); if (this.z < 0) this.z = this.Z.length; return this; }
  /** 改用世界座標（原點歸零），只指定分區 */
  zone(x) { this.at(x, 0, 0); this.m.identity(); return this; }
  bat(mat) { mat = this.alias?.[mat] || mat; const k = mat + this.z + (this.cast ? 'c' : ''); return this.b[k] ||= { mat, cast: this.cast, p: [], n: [], u: [], c: [], i: [] }; }
  put(mat, G, x, y, z, o = {}) {
    const B = this.bat(mat), k = B.p.length / 3, am = this.M[this.alias?.[mat]], t = (am?.own ? am : this.M[mat]).tile || 1, { P, N, I } = G; this.l.makeRotationFromEuler(this.e.set(o.rx || 0, o.ry || 0, o.rz || 0)).setPosition(x, y, z); this.w.multiplyMatrices(this.m, this.l); nm.setFromMatrix4(this.w); C.set(o.col ?? 0xffffff); if (o.k) C.multiplyScalar(o.k); const neon = mat === 'neon';
    for (let i = 0; i < P.length; i += 3) { p.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(this.w); n.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(nm).normalize(); B.p.push(p.x, p.y, p.z); B.n.push(n.x, n.y, n.z); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); if (ay > ax && ay > az) B.u.push(p.x / t, p.z / t); else if (ax > az) B.u.push(p.z / t, p.y / t); else B.u.push(p.x / t, p.y / t);
      // 貼近地面的部分漸暗，朝下的面也暗一點：便宜的接觸陰影
      const s = neon || this.flat ? 1 : (.5 + .5 * Math.min(1, Math.max(0, p.y) / .55)) * (n.y < -.5 ? .6 : 1); B.c.push(C.r * s, C.g * s, C.b * s); }
    if (o.uv) for (let i = 0, U = o.uv, q = B.u.length - U.length; i < U.length; i++) B.u[q + i] = U[i]; // 用幾何自己的貼圖座標
    for (let i = 0; i < I.length; i++) B.i.push(k + I[i]); return this;
  }
  box(mat, x, y, z, w, h, d, o = {}) { const b = o.b === 0 || !this.hi ? 0 : Math.min(o.b ?? .012, w * .3, h * .3, d * .3); return this.put(mat, bevelBox(w, h, d, b), x, y, z, o); }
  cyl(mat, x, y, z, r, h, o = {}) { const s = o.seg || (this.hi ? 14 : 8), k = `c${r}|${o.rt ?? r}|${h}|${s}|${o.open}`; let G = boxCache.get(k); if (!G) boxCache.set(k, G = raw(new THREE.CylinderGeometry(o.rt ?? r, r, h, s, 1, !!o.open))); if (o.axis === 'x') o = { ...o, rz: Math.PI / 2 }; else if (o.axis === 'z') o = { ...o, rx: Math.PI / 2 }; return this.put(mat, G, x, y, z, o); }
  ball(mat, x, y, z, r, o = {}) { const k = 's' + r.toFixed(2) + (o.seg || ''); let G = boxCache.get(k); if (!G) boxCache.set(k, G = raw(new THREE.SphereGeometry(r, o.seg || (this.hi ? 10 : 6), this.hi ? 7 : 4))); return this.put(mat, G, x, y, z, o); }
  geo(mat, g, x = 0, y = 0, z = 0, o = {}) { return this.put(mat, raw(g), x, y, z, o); }
  ring(mat, x, y, z, R, r, o = {}) { return this.put(mat, raw(new THREE.TorusGeometry(R, r, this.hi ? r < .04 ? 5 : 8 : 4, this.hi ? R < .2 ? 12 : R < .5 ? 18 : R < 1 ? 28 : 44 : R < .5 ? 10 : 20)), x, y, z, { rx: Math.PI / 2, ...o }); }
  /** 兩點之間的一根桿子 */
  bar(mat, a, b, w, o = {}) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(), m = A.add(B).multiplyScalar(.5); this.e.setFromQuaternion(this.q.setFromUnitVectors(V(0, 0, 1), d.normalize())); const r = { rx: this.e.x, ry: this.e.y, rz: this.e.z }; return this.put(mat, bevelBox(w, o.h || w, L, 0), m.x, m.y, m.z, { ...o, ...r }); }
  tube(mat, pts, r, o = {}) { return this.put(mat, raw(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => V(...q))), o.n || (this.hi ? 16 : 8), r, this.hi ? 7 : 4)), 0, 0, 0, o); }
  /** 一張面。uv: [u0, v0, u1, v1]；預設朝 +z，用 ry / rx 轉 */
  quad(mat, x, y, z, w, h, uv, o = {}) { const B = this.bat(mat), k = B.p.length / 3; this.l.makeRotationFromEuler(this.e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')).setPosition(x, y, z); this.w.multiplyMatrices(this.m, this.l); nm.setFromMatrix4(this.w); n.set(0, 0, 1).applyMatrix3(nm); C.set(o.col ?? 0xffffff); const c = o.raw || [C.r * (o.k || 1), C.g * (o.k || 1), C.b * (o.k || 1)]; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.set((i - .5) * w, (j - .5) * h, 0).applyMatrix4(this.w); B.p.push(p.x, p.y, p.z); B.n.push(n.x, n.y, n.z); B.u.push(uv[0] + (uv[2] - uv[0]) * i, uv[1] + (uv[3] - uv[1]) * j); B.c.push(...c); } B.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this; }
  build(group) {
    let tris = 0; for (const k in this.b) { const B = this.b[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); g.setIndex(B.i); const m = new THREE.Mesh(g, this.M[B.mat].mat); m.name = 'kit ' + k; const flat = /neon|room|decal|glow|lit|puddle|pane|ctl|cdec|ddec|ndec|kdec|tdec|drk/.test(B.mat); m.castShadow = B.cast && !flat; m.receiveShadow = !/neon|room|glow|lit/.test(B.mat); if (B.mat === 'decal' || B.mat === 'puddle') m.renderOrder = 1; if (B.mat === 'glow') m.renderOrder = 2; group.add(m); tris += B.i.length / 3; } this.b = {}; boxCache.clear(); return tris;
  }
}

/* ---------- 貼花圖集：標線、人孔蓋、海報、編號、直招，全部在一張圖上 ---------- */
export const DECAL = {};
export function decalAtlas() {
  const S = 2048, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); let k = 3; const R = () => (k = (k * 16807) % 2147483647) / 2147483647, F = '"Noto Sans TC","Microsoft JhengHei",sans-serif';
  const cell = (name, x, y, w, h, f) => { DECAL[name] = [(x + 2) / S, 1 - (y + h - 2) / S, (x + w - 2) / S, 1 - (y + 2) / S]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); }, wear = (w, h, a = .5, n = 260) => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.globalAlpha = R() * a; const r = 1 + R() * R() * 16; g.beginPath(); g.ellipse(R() * w, R() * h, r, r * (.3 + R()), R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  cell('manhole', 0, 0, 256, 256, () => { g.fillStyle = '#26292c'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.strokeStyle = '#5a5f64'; g.lineWidth = 6; g.stroke(); g.lineWidth = 3; for (let r = 24; r < 116; r += 18) { g.setLineDash([12, 8]); g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } g.setLineDash([]); g.fillStyle = '#7b8086'; g.font = `900 34px ${F}`; g.textAlign = 'center'; g.fillText('霓都', 128, 140); });
  cell('grate', 256, 0, 256, 128, () => { g.fillStyle = '#4b5054'; g.fillRect(4, 4, 248, 120); g.fillStyle = '#060708'; for (let i = 0; i < 14; i++) g.fillRect(14 + i * 16.6, 14, 9, 100); });
  cell('line', 256, 128, 256, 64, (w, h) => { g.fillStyle = '#c9c7bd'; g.fillRect(0, 6, w, h - 12); wear(w, h, .9, 420); });
  cell('yline', 256, 192, 256, 64, (w, h) => { g.fillStyle = '#d2a01e'; g.fillRect(0, 6, w, h - 12); wear(w, h, .9, 380); });
  cell('hazard', 512, 0, 512, 128, (w, h) => { g.fillStyle = '#d9a514'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; for (let i = -2; i < 9; i++) { g.beginPath(); g.moveTo(i * 64 * 2 / 2, h); g.lineTo(i * 64 + 32, h); g.lineTo(i * 64 + 96, 0); g.lineTo(i * 64 + 64, 0); g.fill(); } wear(w, h, .6, 420); });
  cell('stain', 512, 128, 256, 256, () => { for (let i = 0; i < 34; i++) { const x = 128 + (R() - .5) * 120, y = 128 + (R() - .5) * 120, r = 14 + R() * 50, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(8,9,11,.3)'); q.addColorStop(1, 'rgba(8,9,11,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } });
  cell('streak', 768, 128, 128, 256, (w, h) => { for (let i = 0; i < 26; i++) { const q = g.createLinearGradient(0, 0, 0, h * (.4 + R() * .6)); q.addColorStop(0, `rgba(12,10,8,${.2 + R() * .3})`); q.addColorStop(1, 'rgba(12,10,8,0)'); g.fillStyle = q; g.fillRect(R() * w, 0, 1 + R() * 12, h); } });
  cell('ao', 896, 128, 128, 128, (w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = q => Math.min(1, Math.min(q, 1 - q) / .24), s = f((x + .5) / w) * f((y + .5) / h); im.data[(y * w + x) * 4 + 3] = 215 * s * s * (3 - 2 * s); } g.putImageData(im, 896, 128); });
  const text = (name, x, y, w, h, t, s, col, font = 900) => cell(name, x, y, w, h, () => { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${font} ${s}px "Chakra Petch",${F}`; t.split('\n').forEach((l, i, a) => g.fillText(l, w / 2, h / 2 + (i - (a.length - 1) / 2) * s * 1.1, w - 8)); wear(w, h, .55, 200); });
  text('num', 0, 256, 256, 64, 'NGRU 704213 7', 34, '#e6e4dc', 700); text('logo', 0, 320, 256, 128, 'HERON\nLOGISTICS', 50, '#e6e4dc'); text('logo2', 256, 256, 256, 128, '晨曦物流', 60, '#e6e4dc'); text('sten', 256, 384, 256, 64, 'NG-07 ▲ 易碎', 36, '#d8d5c8', 700); text('zone', 0, 448, 512, 128, 'ZONE 07', 112, '#d2a01e'); text('slow', 512, 384, 256, 192, '慢', 180, '#c9c7bd'); text('noentry', 768, 384, 256, 96, '禁止進入', 58, '#e34a3a'); text('graf', 0, 576, 512, 192, '不要相信重生', 78, '#48e0d0'); text('graf2', 512, 576, 512, 192, '我們都是七號', 78, '#ff4f9a');
  // 海報
  const PO = [['更好的明天', 'DAWN CORP', '#0d3b52', '#9fe6ff'], ['今晚開打', 'ARENA LIVE', '#4a0f2c', '#ff6fb0'], ['義肢七折', 'LIMB SALE', '#3b2a08', '#ffc45a'], ['尋人', 'MISSING 06', '#d8d2c2', '#23211d'], ['雨巷拉麵', 'OPEN 24H', '#521310', '#ffd9a0'], ['請勿停留', 'KEEP MOVING', '#16181b', '#ffd23a']];
  PO.forEach(([a, b, bg, fg], i) => cell('poster' + i, i * 170, 768, 170, 256, (w, h) => { g.fillStyle = bg; g.fillRect(4, 4, w - 8, h - 8); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, fg + '55'); q.addColorStop(.6, fg + '00'); g.fillStyle = q; g.fillRect(4, 4, w - 8, h - 8); g.fillStyle = fg; g.beginPath(); if (i === 3) { g.arc(w / 2, 92, 34, 0, 7); g.fill(); g.beginPath(); g.ellipse(w / 2, 168, 56, 46, 0, Math.PI, 0); } else { g.arc(w / 2, 100, 40 + i * 4, .4 + i, 4.6 + i); g.lineTo(w / 2 + 10, 60); } g.fill(); g.textAlign = 'center'; g.font = `900 34px ${F}`; g.fillText(a, w / 2, 212, w - 18); g.font = `700 18px "Chakra Petch",${F}`; g.fillText(b, w / 2, 238); wear(w, h, .35, 90); }));
  // 直式霓虹招牌與燈箱（自發光）
  const VS = [['藥局', '#6dffb0'], ['旅館', '#ff5a9a'], ['義體改造', '#4ad8ff'], ['電玩', '#ffd23a'], ['酒場', '#ff6a4a'], ['診所', '#8fd0ff'], ['網咖', '#b98aff'], ['當舖', '#ffb45a']];
  VS.forEach(([t, col], i) => cell('v' + i, i * 128, 1024, 128, 512, (w, h) => { g.fillStyle = '#090c12'; g.fillRect(0, 0, w, h); g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 16; g.lineWidth = 5; g.strokeRect(11, 11, w - 22, h - 22); const n = t.length, s = Math.min(92, (h - 60) / n); g.font = `900 ${s}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; [...t].forEach((ch, j) => { for (let q = 0; q < 2; q++) g.fillText(ch, w / 2, h / 2 + (j - (n - 1) / 2) * s * 1.12); }); }));
  const HS = [['拉麵　定食', '#ffb35a'], ['二手零件', '#5fe0ff'], ['OPEN 24H', '#ff5a8a'], ['修理・改裝', '#8dffa8'], ['便利商店', '#eaf4ff'], ['CAUTION 注意', '#ffb020']];
  HS.forEach(([t, col], i) => cell('h' + i, 1024, 1024 + i * 85, 512, 84, (w, h) => { g.fillStyle = '#0b0e14'; g.fillRect(0, 0, w, h); g.fillStyle = col + '24'; g.fillRect(0, 0, w, h); g.font = `900 52px "Chakra Petch",${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = 9; g.fillStyle = i === 5 ? col : '#eef2f4'; g.fillText(t, w / 2, h / 2 + 3, w - 24); }));
  // 地面霓虹倒影用的漸層（白色，顏色由頂點決定）
  cell('refl', 1536, 1024, 128, 512, (w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.abs((x + .5) / w - .5) * 2, v = y / h, s = Math.pow(1 - u, 1.4) * Math.pow(v, 1.6) * Math.min(1, (1 - v) * 5) * (.86 + .14 * Math.sin(y * .19 + Math.sin(x * .09 + y * .021) * 3) * Math.sin(y * .047 + x * .06 + 1) - .10 * Math.random()); im.data.set([255, 255, 255, 255 * s], (y * w + x) * 4); } g.putImageData(im, 1536, 1024); });
  atlas2(g, cell, wear, R, F); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** 窗內房間：用視線算出牆、地板、天花板的位置，走動時看得到景深（不是一張平的圖） */
export const roomMat = () => new THREE.ShaderMaterial({ vertexColors: true, uniforms: { fogC: { value: new THREE.Color() }, dens: { value: 0 } }, vertexShader: 'varying vec2 u;varying vec3 c,n,p;void main(){u=uv;c=color;n=mat3(modelMatrix)*normal;vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader: `uniform vec3 fogC;uniform float dens;varying vec2 u;varying vec3 c,n,p;float h(float x){return fract(sin(x*127.1)*43758.5);}
  void main(){float s=c.r,W=c.g,H=c.b;vec3 e=normalize(p-cameraPosition),T=vec3(n.z,0.,-n.x),d=vec3(dot(e,T),e.y,max(1e-3,-dot(e,n))),o=vec3(u.x*W,u.y*H,0.);float D=2.4+h(s+.3)*1.6;vec3 lo=vec3(-.5,-.75,0.),hi=vec3(W+.5,H+.45,D),t3=(mix(lo,hi,step(0.,d))-o)/(d+vec3(1e-5)*(step(0.,d)*2.-1.));float t=min(min(t3.x,t3.y),t3.z);vec3 q=o+d*t;
  vec3 tint=h(s+.7)<.66?vec3(1.,.72,.40):h(s+.7)<.82?vec3(.55,.80,1.):h(s+.7)<.92?vec3(1.,.42,.68):vec3(.55,1.,.72),b=mix(vec3(.62,.55,.48),vec3(.42,.52,.52),h(s+.1));
  if(t==t3.z){vec2 g=vec2(q.x*1.7+h(s)*5.,q.y*2.2);float r=h(floor(g.x)*7.+floor(g.y)*13.+s*40.);b*=.62+.4*step(.45,r);b=mix(b,vec3(h(r*3.),h(r*5.),h(r*7.))*.55,step(.62,r)*step(.12,fract(g.x))*step(.2,fract(g.y)));if(W<1.8){b=mix(vec3(.50,.44,.38),vec3(.36,.44,.46),h(s+.1))*(.86+.14*step(.5,fract(q.x*4.)));vec2 f=abs(q.xy-vec2(W*(.25+.5*h(s+.6)),H*.62))-vec2(.24,.17);float e=max(f.x,f.y);b=mix(b,e<-.03?vec3(h(s+.21),h(s+.32),h(s+.43))*.5:vec3(.06),step(e,0.));f=abs(q.xy-vec2(W*(.75-.5*h(s+.6)),.1))-vec2(.36,.66);b=mix(b,vec3(.11,.085,.07),step(max(f.x,f.y),0.));}}else if(t==t3.y)b*=d.y>0.?.9:.32;else b*=.72;
  vec3 L=vec3(W*.5,H+.3,D*.45);if(W>1.8&&t!=t3.y){float x=t==t3.z?q.x:q.z+9.,y=q.y+.75,ry=floor(y/.42),fy=fract(y/.42),cx=floor(x/.115),r=h(cx*3.1+ry*17.7+s*50.),g2=h(floor(x/.5)*5.3+ry*9.1+s*30.),on=step(fy,.38+.42*g2)*step(.07,fract(x/.115))*step(.13,fract(x/.5)+.06);vec3 pc=.5+.5*cos(6.283*(vec3(0.,.33,.67)+g2*3.+step(.75,r)*.4));b=mix(vec3(.10,.095,.09),mix(pc,vec3(.8),.25)*(.55+.45*r),on);b=mix(b,vec3(.55,.56,.58),step(.90,fy));if(y>2.35)b=vec3(.34,.33,.31);b*=1.25;}
  float a=distance(q,L);vec3 k=b*tint*(.22+1.9/(1.+a*a*1.1));if(t==t3.y&&d.y>0.)k+=tint*smoothstep(.42,.2,a)*3.;
  if(h(s+.55)>.80){float z=D*.4,w=z/d.z;vec2 m=(o+d*w).xy-vec2(W*(.3+.4*h(s+.2)),0.);if(w<t&&(length((m-vec2(0.,1.02))*vec2(1.,.85))<.13||(abs(m.x)<.24-.10*smoothstep(.5,.9,m.y)&&m.y<.87)))k*=.06;}
  float cu=h(s+.9);if(cu<.45){float w=.16+.18*h(s+.4),x=min(u.x,1.-u.x);if(x<w)k=tint*vec3(.55,.42,.38)*(.32+.16*sin(x*W*60.))*(.6+u.y*.5);}else if(cu>.80&&u.y>h(s+.15)*.7)k=mix(k*.25,tint*.42,step(.32,fract(u.y*H*11.)));
  k*=.75+.35*h(s+.05);k+=vec3(.05,.07,.1)*pow(1.-d.z,3.);float f=distance(p,cameraPosition)*dens;gl_FragColor=vec4(mix(fogC,k,exp(-f*f)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
