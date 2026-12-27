// 電漿榴彈：飛行中的彈體、拖尾與爆開的電漿球
import * as THREE from 'three';
import { beam, flash, spark } from './fx.js';
let scene, light; const live = new Map(), booms = [];
const FRES = { vertexShader: 'varying vec3 n,v,p;void main(){n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);p=position;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 c;uniform float k,t;varying vec3 n,v,p;float h(vec3 q){return fract(sin(dot(q,vec3(12.7,78.2,37.7)))*43758.5);}float s(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float a=0.;for(int j=0;j<8;j++){vec3 o=vec3(float(j&1),float((j>>1)&1),float(j>>2));vec3 w=mix(1.-f,f,o);a+=h(i+o)*w.x*w.y*w.z;}return a;}void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float a=s(p*4.+t*3.)*.6+s(p*9.-t*5.)*.4;float vein=smoothstep(.10,.0,abs(a-.5));float e=(pow(f,2.2)*1.2+vein*.9)*k;gl_FragColor=vec4(c*e+vec3(1.)*vein*k*.35,1.);}' };
const mat = () => new THREE.ShaderMaterial({ ...FRES, uniforms: { c: { value: new THREE.Color() }, k: { value: 1 }, t: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
export function initPlasma(s) {
  scene = s; light = new THREE.PointLight(0xb48cff, 0, 16, 1.6); scene.add(light); const g = new THREE.SphereGeometry(1, 36, 22), rg = new THREE.RingGeometry(.82, 1, 56).rotateX(-Math.PI / 2);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(g, mat()), r = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.visible = r.visible = false; scene.add(m, r); booms.push({ m, r, t: 0, R: 3 }); }
}
function shell(c) { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(.055, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })), h = new THREE.Mesh(new THREE.SphereGeometry(.13, 18, 12), mat()); h.material.uniforms.c.value.set(c); h.material.uniforms.k.value = 1.6; g.add(core, h); g.userData.h = h; return g; }
export function plasmaBoom(p, r, c) {
  const B = booms.reduce((a, b) => b.t < a.t ? b : a); B.t = 1; B.R = r; B.m.position.set(p.x, p.y, p.z); B.r.position.set(p.x, p.y + .06, p.z); B.m.material.uniforms.c.value.set(c); B.r.material.color.set(c); B.m.visible = B.r.visible = true; light.position.set(p.x, p.y + .5, p.z); light.color.set(c); light.intensity = 70; const o = new THREE.Vector3(p.x, p.y + .15, p.z); flash(o, 0xffffff, 2.2); flash(o, c, 3.6);
  for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, e = Math.random() * 1.3 - .1, q = o.clone().add(new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(r * (.5 + Math.random() * .5))); beam(o, q, c, 1); spark(q, i % 2 ? c : 0xffffff, .5); }
}
export function updatePlasma(W, dt) {
  for (const s of W?.shells || []) { let m = live.get(s); if (!m) { m = shell(s.w.color); m.userData.l = new THREE.Vector3(s.pos.x, s.pos.y, s.pos.z); if (s.a.isMe) m.userData.l.y -= .12; scene.add(m); live.set(s, m); } m.position.set(s.pos.x, s.pos.y, s.pos.z); m.userData.h.material.uniforms.t.value += dt * 4; m.rotation.x += dt * 9; const l = m.userData.l; if (l.distanceTo(m.position) > .45) { beam(l, m.position, s.w.color, 0); l.copy(m.position); } }
  for (const [s, m] of live) if (!W?.shells.includes(s)) { scene.remove(m); m.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); live.delete(s); }
  if (light) light.intensity *= Math.exp(-dt * 9); for (const B of booms) if (B.m.visible) { B.t -= dt * 2.4; if (B.t <= 0) { B.m.visible = B.r.visible = false; continue; } const k = 1 - B.t, e = 1 - (1 - k) ** 3; B.m.scale.setScalar(B.R * (.2 + .8 * e)); B.m.material.uniforms.k.value = B.t * 1.5; B.m.material.uniforms.t.value += dt; B.r.scale.setScalar(B.R * (.2 + 1.0 * e)); B.r.material.opacity = B.t * .8; }
}
