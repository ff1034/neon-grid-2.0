// 煙霧、閃光、投擲物、拋物線預覽，以及相位衝刺的殘影與光道
import * as THREE from 'three';
import { NADES } from '../sim/data.js';
import { nadeFrom, nadeStep } from '../sim/world.js';
import { MOBILE } from './actors.js';
import { beam, flash } from './fx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), add = THREE.AdditiveBlending, X = V(1, 0, 0), Z = V(0, 0, 1);
let scene, puffTex;
function puff() {   // 一團煙：很多小圓疊起來，邊緣不規則
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); for (let i = 0; i < 70; i++) { const a = Math.random() * 6.3, r = Math.random() ** .7 * 40, x = n / 2 + Math.cos(a) * r, y = n / 2 + Math.sin(a) * r, s = 10 + Math.random() * 20 * (1 - r / 56), l = 150 + Math.random() * 90 | 0, h = g.createRadialGradient(x, y, 0, x, y, s); h.addColorStop(0, `rgba(${l},${l},${l},.17)`); h.addColorStop(1, `rgba(${l},${l},${l},0)`); g.fillStyle = h; g.fillRect(0, 0, n, n); } return new THREE.CanvasTexture(c);
}

/* ---------- 煙霧 ---------- */
const N = MOBILE ? 20 : 46, clouds = new Map();
function smokeMat() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: puffTex }, age: { value: 0 }, left: { value: 9 }, r: { value: 4 }, base: { value: V() }, fogC: { value: new THREE.Color() }, dens: { value: 0 } },
    vertexShader: `attribute vec4 s;attribute vec3 o;uniform float age,left,r;uniform vec3 base;varying vec2 u;varying float a,h,d;
      void main(){float g=1.-exp(-age*2.6);vec3 p=o*r*g;p.y=max(-1.05,p.y*.52)+sin(age*.35+s.x*9.)*.12;float t=age*.16+s.x*6.28;p.xz+=vec2(cos(t),sin(t))*.28*g;
      float ro=s.x*6.28+age*(s.y-.5)*.35,c=cos(ro),n=sin(ro);vec4 m=viewMatrix*vec4(base+p,1.);m.xy+=mat2(c,n,-n,c)*position.xy*(s.z*r*(.35+.65*g));gl_Position=projectionMatrix*m;u=uv;d=-m.z;h=clamp(p.y/2.6+.45,0.,1.);
      a=s.w*smoothstep(0.,.25,age)*smoothstep(0.,2.5,left)*smoothstep(.25,1.5,d);}`,
    fragmentShader: `uniform sampler2D map;uniform vec3 fogC;uniform float dens;varying vec2 u;varying float a,h,d;
      void main(){vec4 t=texture2D(map,u);vec3 c=mix(vec3(.15,.17,.21),vec3(.52,.56,.62),h*.75+t.r*.25)*(.62+.5*t.r);c=mix(c,fogC,1.-exp(-dens*dens*d*d));gl_FragColor=vec4(c,min(1.,t.a*1.25)*a);if(gl_FragColor.a<.01)discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
}
let puffGeo;
function smokeGeo() {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; const s = [], o = []; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), t = i * 2.4, k = .3 + .58 * Math.cbrt(Math.random()); o.push(Math.cos(t) * r * k, y * k, Math.sin(t) * r * k); s.push(Math.random(), Math.random(), (MOBILE ? 1.05 : .8) + Math.random() * .35, .82); }
  g.setAttribute('s', new THREE.InstancedBufferAttribute(new Float32Array(s), 4)); g.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(o), 3)); g.instanceCount = N; return g;
}

/* ---------- 投擲物 ---------- */
const nades = new Map(); let nadeGeo;
function nadeMesh(kind) {
  nadeGeo ||= { b: new THREE.CylinderGeometry(.034, .034, .11, 14), c: new THREE.CylinderGeometry(.022, .03, .03, 12).translate(0, .068, 0), s: new THREE.BoxGeometry(.012, .085, .02).translate(.037, .045, 0), r: new THREE.CylinderGeometry(.0355, .0355, .018, 14).translate(0, .015, 0) };
  const g = new THREE.Group(), m = (k, c, o = {}) => g.add(new THREE.Mesh(nadeGeo[k], new THREE.MeshStandardMaterial({ color: c, roughness: .45, metalness: .6, ...o }))); m('b', kind === 'smoke' ? 0x4c5a48 : 0x3a3f46); m('c', 0x9aa0a4); m('s', 0xb8bcc0); g.add(new THREE.Mesh(nadeGeo.r, new THREE.MeshBasicMaterial({ color: new THREE.Color(kind === 'smoke' ? 0x8dff9a : 0xbfe6ff).multiplyScalar(1.6) }))); g.scale.setScalar(1.5); return g;
}
let arc, ring;
/** 按住投擲鍵時的拋物線；跟真正的飛行用同一段計算 */
export function preview(W, kind) {
  if (!arc) { arc = new THREE.InstancedMesh(new THREE.SphereGeometry(.028, 6, 5), new THREE.MeshBasicMaterial({ color: 0xd8f1ff, transparent: true, opacity: .85, depthWrite: false }), 34); arc.frustumCulled = false; ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, side: 2, depthWrite: false })); scene.add(arc, ring); }
  arc.visible = ring.visible = !!kind; if (!kind) return; const n = nadeFrom(W.T, W.me), m = new THREE.Matrix4(); let c = 0; for (let i = 0; i < NADES[kind].fuse * 60 && !n.rest; i++) { nadeStep(W.T, n, 1 / 60); if (i % 3 === 2 && c < 34) arc.setMatrixAt(c++, m.makeTranslation(n.pos.x, n.pos.y, n.pos.z)); } arc.count = c; arc.instanceMatrix.needsUpdate = true; const r = kind === 'smoke' ? NADES.smoke.r : 1.2; ring.position.set(n.pos.x, n.pos.y + .06, n.pos.z); ring.scale.setScalar(r); ring.material.color.set(kind === 'smoke' ? 0x9dffb0 : 0xcfeaff);
}

/* ---------- 閃光 ---------- */
let bangL, bangS;
export function bang(p) { bangL.position.set(p.x, p.y + .3, p.z); bangL.intensity = 900; bangS.position.copy(bangL.position); bangS.material.opacity = 1; bangS.visible = true; bangS.scale.setScalar(5); }

/* ---------- 相位衝刺 ---------- */
const holo = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add, uniforms: { c: { value: new THREE.Color() }, k: { value: 0 } },
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    varying vec3 n,v,w;void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 m=viewMatrix*vec4(transformed,1.);w=transformed;n=normalize(mat3(viewMatrix)*objectNormal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader: 'uniform vec3 c;uniform float k;varying vec3 n,v,w;void main(){float f=pow(1.-abs(dot(n,v)),1.6),s=.55+.45*step(.35,fract(w.y*34.)),g=step(1.-k*1.25,fract(sin(dot(floor(w.xyz*vec3(9.,26.,9.)),vec3(12.9,78.2,37.7)))*43758.5));gl_FragColor=vec4(c*(f*2.1+.22)*s*g*k,1.);}' });
const images = [], gates = []; let ii = 0, gi = 0;
/** 把某個角色此刻的姿勢凍結成一個全息殘影 */
function afterimage(view, color) {
  const src = []; view.model.traverse(o => { if (o.isSkinnedMesh) src.push(o); }); if (!src.length) return; const n = MOBILE ? 8 : 14; let I = images[ii++ % n]; if (!I) images.push(I = { m: [], t: 0, mat: holo(), g: new THREE.Group() }), scene.add(I.g);
  src.forEach((s, i) => { s.skeleton.update(); if (!s.skeleton.boneTexture) s.skeleton.computeBoneTexture(); let m = I.m[i]; if (!m || m.skeleton.bones.length !== s.skeleton.bones.length) { if (m) { I.g.remove(m); m.skeleton.dispose(); } const sk = new THREE.Skeleton(s.skeleton.bones.slice(), s.skeleton.boneInverses); sk.computeBoneTexture(); sk.update = () => { }; m = I.m[i] = new THREE.SkinnedMesh(s.geometry, I.mat); m.bind(sk, s.bindMatrix); m.frustumCulled = false; I.g.add(m); } m.geometry = s.geometry; m.bindMatrix.copy(s.bindMatrix); m.skeleton.boneMatrices.set(s.skeleton.boneMatrices); m.skeleton.boneTexture.needsUpdate = true; });
  I.mat.uniforms.c.value.set(color); I.t = I.life = .55; I.g.visible = true;
}
/** 衝刺起點與終點的能量環，垂直於前進方向 */
function gate(p, dir, color, big = 1) {
  let G = gates[gi++ % 8]; if (!G) { const m = new THREE.Mesh(gate.g ||= new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: add, uniforms: { c: { value: new THREE.Color() }, k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float k;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x),q=.25+.7*k,w=.018+.05*(1.-k),e=exp(-pow((r-q)/w,2.)),b=exp(-pow((r-q*.8)/.16,2.))*.28,s=.6+.4*sin(a*24.+k*40.)*sin(a*7.-k*22.);gl_FragColor=vec4(c*(e*2.6*s+b)*(1.-k)*(1.-k),1.);}' })); gates.push(G = { m, t: 0 }); scene.add(m); }
  G.m.position.copy(p); G.m.quaternion.setFromUnitVectors(Z, dir); G.m.scale.set(1.15 * big, 1.5 * big, 1); G.m.material.uniforms.c.value.set(color); G.t = G.life = .5; G.m.visible = true;
}
const runs = new Map();
/** a 開始衝刺；view 是別人的模型（自己是 null） */
export function dashStart(a, view, color) { const d = V(a.dash.x, 0, a.dash.z), p = V(a.pos.x, a.pos.y + 1, a.pos.z); runs.set(a, { view, color, d, last: p.clone(), acc: 0, t: 0 }); if (view) { afterimage(view, color); gate(p, d, color); flash(p, color, 1.1); } }
/** 第一人稱的光道：一根包住鏡頭的管子，光絲沿衝刺方向往後流 */
let tun, warp = 0; export const dashFeel = { t: 0, side: 0 };
export function initGadgets(s, vm) {
  scene = s; puffTex = puff(); puffGeo = smokeGeo(); bangL = new THREE.PointLight(0xe8f4ff, 0, 40, 1.4); bangS = new THREE.Sprite(new THREE.SpriteMaterial({ color: new THREE.Color(5, 5.4, 6), map: puffTex, blending: add, transparent: true, depthWrite: false })); bangS.visible = false; s.add(bangL, bangS);
  tun = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, 7, 48, 1, true).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: 2, blending: add, uniforms: { k: { value: 0 }, t: { value: 0 }, c: { value: new THREE.Color(.35, .8, 1.25) } }, vertexShader: 'varying vec2 u;varying float z;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);z=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform float k,t;uniform vec3 c;varying vec2 u;varying float z;float h(float n){return fract(sin(n*91.7)*43758.5);}void main(){float s=0.;for(int i=0;i<2;i++){float n=i==0?96.:41.,id=floor(u.x*n),r=h(id+float(i)*17.),x=abs(fract(u.x*n)-.5)*2.,f=fract(u.y*(1.+r)+t*(2.6+r*3.)+r*7.);s+=step(.62,r)*smoothstep(1.,.1,x)*smoothstep(0.,.75,f)*smoothstep(1.,.93,f)*(i==0?1.:.55);}float e=smoothstep(.0,.16,u.y)*smoothstep(1.,.84,u.y);vec3 q=mix(c,vec3(.95,.35,1.1),h(floor(u.x*41.))*.55);gl_FragColor=vec4(q*s*e*k*1.5,1.);}' })); tun.renderOrder = -1; tun.visible = false; tun.frustumCulled = false; vm.s.add(tun);
}
export function clearGadgets() { for (const m of clouds.values()) scene.remove(m); clouds.clear(); for (const m of nades.values()) scene.remove(m); nades.clear(); runs.clear(); for (const L of [images, gates]) for (const I of L) { I.t = 0; (I.g || I.m).visible = false; } if (arc) arc.visible = ring.visible = false; bangL.intensity = 0; bangS.visible = false; warp = 0; tun.visible = false; dashFeel.t = 0; }
const el = {}, op = (id, v) => { const e = el[id] ||= document.querySelector(id); v = v < .01 ? 0 : v; if (e._v !== v) { e._v = v; e.style.opacity = v; } };
export function updateGadgets(dt, W, cam, S) {
  const me = W.me;
  for (const c of W.clouds) { let m = clouds.get(c); if (!m) { m = new THREE.Mesh(puffGeo, smokeMat()); m.frustumCulled = false; m.renderOrder = 4; m.material.uniforms.base.value.set(c.x, c.y, c.z); m.material.uniforms.r.value = c.r; scene.add(m); clouds.set(c, m); } const u = m.material.uniforms; u.age.value = c.age; u.left.value = c.t; u.fogC.value.copy(scene.fog.color); u.dens.value = scene.fog.density; }
  let haze = 0; for (const [c, m] of clouds) { if (!W.clouds.includes(c)) { scene.remove(m); m.material.dispose(); clouds.delete(c); continue; } const d = Math.hypot(cam.position.x - c.x, (cam.position.y - c.y) * 1.5, cam.position.z - c.z) / c.r; haze = Math.max(haze, Math.min(1, (1 - d) * 2.2) * Math.min(1, c.age * 1.5) * Math.min(1, c.t / 2)); } op('#haze', haze * .86);
  for (const n of W.nades) { let m = nades.get(n); if (!m) { m = nadeMesh(n.kind); scene.add(m); nades.set(n, m); } m.position.set(n.pos.x, n.pos.y, n.pos.z); if (!n.rest) { m.rotation.x += dt * 13; m.rotation.z += dt * 7; } } for (const [n, m] of nades) if (!W.nades.includes(n)) { scene.remove(m); nades.delete(n); }
  bangL.intensity *= Math.exp(-dt * 13); if (bangS.visible) { bangS.material.opacity -= dt * 6; bangS.scale.addScalar(dt * 30); if (bangS.material.opacity <= 0) bangS.visible = false; }
  op('#flash', me.alive ? Math.min(1, me.blind / 1.3) ** .8 * (S.flash < 1 ? .72 : 1) : 0); el['#flash'].classList.toggle('soft', S.flash < 1);
  // 被閃到的敵人頭上冒白光點，一眼看得出誰看不見
  for (const a of W.actors) if (a.alive && a.blind > .15 && !a.isMe && Math.random() < dt * 14) flash(V(a.pos.x + (Math.random() - .5) * .35, a.pos.y + 1.75 + Math.random() * .25, a.pos.z + (Math.random() - .5) * .35), 0xeaf6ff, .3);
  // 衝刺
  for (const [a, r] of runs) { const p = V(a.pos.x, a.pos.y + 1, a.pos.z), L = p.distanceTo(r.last); if (r.view && L > .05) { r.acc += L; for (let i = 0; i < (MOBILE ? 3 : 6); i++) { const o = V((Math.random() - .5) * .5, Math.random() * 1.7 - .9, (Math.random() - .5) * .5); beam(r.last.clone().add(o), p.clone().add(o), r.color, i % 3 ? 1 : 2); } if (r.acc > (MOBILE ? 1.8 : 1.1)) { r.acc = 0; afterimage(r.view, r.color); } } r.last.copy(p); r.t += dt; if (!a.dash || !a.alive || r.t > .6) { runs.delete(a); if (r.view) { gate(p, r.d, r.color, .8); flash(p, r.color, .8); } } }
  for (const I of images) if (I.t > 0) { I.t -= dt; const k = Math.max(0, I.t / I.life); I.mat.uniforms.k.value = k; if (I.t <= 0) I.g.visible = false; }
  for (const G of gates) if (G.t > 0) { G.t -= dt; G.m.material.uniforms.k.value = 1 - Math.max(0, G.t / G.life); if (G.t <= 0) G.m.visible = false; }
  const F = dashFeel; if (F.t > 0) { F.t -= dt; const k = Math.max(0, F.t / .5); tun.visible = true; tun.material.uniforms.k.value = Math.min(1, k * 1.7) * (.35 + .65 * (S.shake > 0 ? 1 : .4)); tun.material.uniforms.t.value += dt; tun.quaternion.setFromUnitVectors(Z, F.dir.clone().applyQuaternion(cam.quaternion.clone().invert())); op('#phase', k * k * .9); if (F.t <= 0) { tun.visible = false; op('#phase', 0); } }
}
/** 自己衝刺時的畫面感受 */
export function dashMe(a) { const s = Math.sin(a.yaw), c = Math.cos(a.yaw); dashFeel.t = .5; dashFeel.dir = V(-a.dash.x, 0, -a.dash.z); dashFeel.side = a.dash.x * c - a.dash.z * s; const p = V(a.pos.x, a.pos.y + 1, a.pos.z); gate(p.clone().addScaledVector(V(a.dash.x, 0, a.dash.z), 3.2), V(a.dash.x, 0, a.dash.z), 0x58c8ff, 1.15); gate(p.clone().addScaledVector(V(a.dash.x, 0, a.dash.z), 7.2), V(a.dash.x, 0, a.dash.z), 0xc070ff, .95); }
