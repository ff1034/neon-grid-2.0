// 角色與槍模：八個角色共用一副骨架（動作在 anims.glb），槍由雙手反向運動學握住，第一人稱與第三人稱同一套
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { WEAPONS } from '../sim/data.js';
import { modModel } from './mods.js';

export const MOBILE = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('./vendor/draco/').preload()), cache = {};
/** 手機一律用 _low 版；同一個檔案只抓一次 */
export async function load(name) { const f = MOBILE && name !== 'anims' && !name.endsWith('_low') ? name + '_low' : name; return cache[f] ||= loader.loadAsync(`./models/${f}.glb`).catch(e => { console.warn('載入失敗', f, e); delete cache[f]; return null; }); }

/** glb 檔名 → 已載入的模型（load 過才有） */
const ready = {}, V3 = () => new THREE.Vector3(), QT = () => new THREE.Quaternion();
export async function need(names) { const r = await Promise.all(names.map(async n => ready[n] ||= await load(n))); return r.every(Boolean); }
export const have = n => ready[n];

/* 槍的資料：座標以握把頂端為原點，x 右、y 上、z 後。L = 左手掌托住的位置，mag = 彈匣，ads = 瞄具高度 */
const GUNS = [
  { id: 'gun_pulse', L: [0, -.020, -.205], mag: [0, -.10, .18], ads: .101, fp: [.150, -.165, -.46], tp: [.105, .135, -.27] },
  { id: 'gun_arc', L: [0, -.030, -.215], mag: [0, -.03, -.05], ads: .104, fp: [.150, -.160, -.47], tp: [.105, .135, -.27] },
  { id: 'gun_rail', L: [0, -.026, -.255], mag: [0, -.07, -.09], ads: .101, fp: [.155, -.165, -.45], tp: [.105, .135, -.26] },
  { id: 'gun_mp', L: [0, -.026, -.205], mag: [0, -.10, -.11], ads: .1005, fp: [.145, -.160, -.44], tp: [.105, .135, -.27] },
  { id: 'gun_lm', L: [0, -.036, -.285], mag: [0, -.09, -.15], ads: .1175, fp: [.160, -.175, -.40], tp: [.105, .135, -.26] },
  { id: 'gun_pl', L: [0, -.016, -.245], mag: [0, .00, -.096], ads: .1235, fp: [.155, -.170, -.44], tp: [.105, .135, -.27] }];
export const GUN_FILES = GUNS.slice(0, 3).map(g => g.id);
/* 手腕相對握點的位置，與手掌相對持槍動作的轉角（左手翻到護木下方） */
export const HOLD = { R: [.016, -.052, .088], L: [0, -.060, .080], Lrot: [0, -.45, .85] };

/** 色調映射會把亮色洗白，先把飽和度拉高 */
const vivid = c => { const o = new THREE.Color(c), h = {}; o.getHSL(h); return o.setHSL(h.h, 1, Math.min(.5, h.l)).multiplyScalar(.9); };
/** 邊緣光：暗巷裡也看得出人形，顏色跟陣營走 */
function rim(m, glow) {
  const u = { value: vivid(glow).lerp(new THREE.Color(.55, .7, 1), .45).multiplyScalar(.5) };
  m.onBeforeCompile = s => { s.uniforms.uRim = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;').replace('#include <opaque_fragment>', 'outgoingLight += uRim * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.2) * (.35 + .65 * saturate(normal.y * .6 + .5)) + diffuseColor.rgb * .05;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'rim';
}
const BALL = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.6);   // 固定的裁切球，省下每格重算
function skin(root, glow, shadow = true) {
  root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = shadow && !MOBILE; o.receiveShadow = true; if (o.isSkinnedMesh) o.boundingSphere = BALL;
    if (/Glow/.test(o.material.name)) o.material = new THREE.MeshBasicMaterial({ color: vivid(glow) });
    else { const n = o.material = o.material.clone(); n.envMapIntensity = shadow ? 2.1 : 1.35; if (n.normalMap) n.normalScale.setScalar(1.15); if (shadow) { n.color.setScalar(1.55); rim(n, glow); } }
  }); return root;
}
const freeze = root => root.traverse(o => { if (o.isMesh) o.material.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); });
const bonesOf = root => { const b = {}; root.traverse(o => { if (o.isBone) b[o.name] = o; }); return b; };
const upper = (c, model) => { const r = model.getObjectByName('spine_03'), keep = new Set(); r.traverse(o => keep.add(o.name)); return new THREE.AnimationClip(c.name + '_u', c.duration, c.tracks.filter(t => keep.has(t.name.split('.')[0]))); };
export const clipOf = n => ready.anims.animations.find(q => q.name === n);
const clip = n => ready.anims.animations.find(q => q.name === n);

/* ---------- 雙手持槍 ---------- */
const pA = V3(), pB = V3(), pC = V3(), pD = V3(), pE = V3(), pW = V3(), sc = V3(), q0 = QT(), q1 = QT(), q2 = QT(), X = new THREE.Vector3(1, 0, 0), POLE = { r: new THREE.Vector3(.55, -1, .15), l: new THREE.Vector3(-.5, -1, .05) }, pole = V3();
const pos = (b, v) => v.setFromMatrixPosition(b.matrixWorld);
function worldQ(b, q) { b.parent.matrixWorld.decompose(pC, q1, sc); b.quaternion.copy(q1.invert()).multiply(q); b.updateMatrixWorld(true); }
function aim(b, child, to) { pos(b, pA); pos(child, pB).sub(pA).normalize(); pD.copy(to).sub(pA).normalize(); q0.setFromUnitVectors(pB, pD); b.matrixWorld.decompose(pC, q2, sc); worldQ(b, q0.multiply(q2)); }
/** 兩節手臂伸到 target，手掌轉成 hq；frame 是決定手肘方向的座標系 */
function reach(B, side, target, hq, frame) {
  const u = B['upperarm_' + side], l = B['lowerarm_' + side], h = B['hand_' + side]; pos(u, pA); const L1 = pos(l, pB).distanceTo(pA), L2 = pos(h, pC).distanceTo(pB); pD.copy(target).sub(pA); const d = Math.min(pD.length(), (L1 + L2) * .997); pD.normalize();
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), k = Math.sqrt(Math.max(0, L1 * L1 - a * a)); pole.copy(POLE[side]).applyQuaternion(frame); pole.addScaledVector(pD, -pole.dot(pD)).normalize(); pW.copy(pA).addScaledVector(pD, d); pE.copy(pA).addScaledVector(pD, a).addScaledVector(pole, k);
  aim(u, l, pE); aim(l, h, pW); worldQ(h, hq);
}
/** 從持槍動作讀出手掌方向，全部角色共用 */
let ref = null;
function handRef(gltf) {
  if (ref) return ref; const g = new THREE.Group(), m = SkeletonUtils.clone(gltf.scene); m.rotation.y = Math.PI; g.add(m); const mx = new THREE.AnimationMixer(m); mx.clipAction(clip('Pistol_Idle_Loop')).play(); mx.update(0); g.updateMatrixWorld(true); const b = bonesOf(m), r = QT(), l = QT(); b.hand_r.matrixWorld.decompose(pA, r, sc); b.hand_l.matrixWorld.decompose(pA, l, sc); return ref = { r, l };
}
const tq = QT(), tv = V3(), eu = new THREE.Euler(), fq = QT();
/** gun：槍的群組（世界矩陣已更新）；rp：換彈進度 0..1 */
function holdGun(B, gun, G, R, rp = -1) {
  gun.matrixWorld.decompose(tv, fq, sc); const gp = tv.clone(), f = fq.clone(); reach(B, 'r', tv.set(...HOLD.R).applyQuaternion(f).add(gp), tq.copy(f).multiply(R.r), f);
  const L = pW.set(...G.L).clone(); let roll = 1; if (rp >= 0) { const m = V3().set(...G.mag), out = V3().set(-.10, -.30, .10), k = rp < .22 ? [L, m, rp / .22] : rp < .42 ? [m, out, (rp - .22) / .2] : rp < .66 ? [out, m, (rp - .42) / .24] : rp < .78 ? [m, m, 0] : [m, L, (rp - .78) / .22], t = k[2] * k[2] * (3 - 2 * k[2]); L.copy(V3().lerpVectors(k[0], k[1], t)); }
  eu.set(...HOLD.Lrot); reach(B, 'l', tv.set(...HOLD.L).add(L).applyQuaternion(f).add(gp), tq.copy(f).multiply(q0.setFromEuler(eu)).multiply(R.l), f); return roll;
}
function gunModel(file, glow, shadow) { const G = new THREE.Group(), m = skin(ready[file].scene.clone(true), glow, shadow); m.rotation.y = Math.PI; G.add(m); return G; }

export class ActorView {
  constructor(scene, a) {
    this.a = a; this.g = new THREE.Group(); this.scene = scene; const f = a.foe, gltf = ready[f ? f.model || a.kind : a.op.id]; this.glow = f ? f.glow : a.team === 1 ? 0x49c8ff : 0xff5a3c; const model = this.model = skin(SkeletonUtils.clone(gltf.scene), this.glow); model.rotation.y = Math.PI;
    model.scale.setScalar(f?.size || (a.kind === 'rusher' ? 1.05 : 1)); this.g.add(model); scene.add(this.g); this.ref = handRef(gltf);
    this.mx = new THREE.AnimationMixer(model); const act = (n, up) => this.mx.clipAction(up ? upper(clip(n), model) : clip(n));
    this.act = { idle: act('Pistol_Idle_Loop'), walk: act('Walk_Loop'), run: act('Jog_Fwd_Loop'), sprint: act('Sprint_Loop'), jump: act('Jump_Loop'), death: act('Death01'), hurt: act('Hit_Chest', 1), aim: act('Pistol_Idle_Loop', 1) };
    for (const k of ['hurt', 'death']) { this.act[k].setLoop(THREE.LoopOnce, 1); this.act[k].clampWhenFinished = k === 'death'; } this.act.aim.setEffectiveWeight(6).play();
    this.bones = bonesOf(model); this.base = null; this.p = { ...a.pos }; this.kick = 0; this.low = 0; this.hot = 0; this.rt = this.rd = 0; if (f?.tint) model.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) o.material.color.set(f.tint).multiplyScalar(1.6); }); this.wi = -1; this.setGun(a.wi); if (a.civ) this.gun.visible = false; if (ActorView.rig) { if (f?.rig) this.g.add(this.rig = ActorView.rig(f.rig)); if (f?.guard) { this.g.add(this.shield = ActorView.rig('shield')); this.shield.position.set(-.1, 1.02, -.66); } }
    // 掃描時隔牆看得到的輪廓
    this.ghost = new THREE.Mesh(ActorView.cap ||= new THREE.CapsuleGeometry(.34, 1.05, 4, 10).translate(0, .9, 0), new THREE.MeshBasicMaterial({ color: 0xff6a4a, transparent: true, opacity: .45, depthTest: false, blending: THREE.AdditiveBlending })); this.ghost.renderOrder = 9; this.ghost.visible = false; this.g.add(this.ghost);
  }
  setGun(wi) { if (this.wi === wi) return; if (this.gun) { this.gun.removeFromParent(); freeze(this.gun); } this.wi = wi; this.gun = gunModel(GUNS[wi].id + '_low', this.a.foe ? this.glow : WEAPONS[wi].color); this.g.add(this.gun); this.muzzle = this.gun.getObjectByName('Muzzle'); }
  set(k, ts = 1) { const a = this.act[k]; a.setEffectiveTimeScale(ts); if (this.base === k) return; if (this.base) this.act[this.base].fadeOut(.16); a.reset().setEffectiveWeight(1).fadeIn(.16).play(); this.base = k; }
  once(k, d) { if (k === 'fire') { this.kick = [.55, 1, 1, .45, .7, 1][this.wi]; this.hot = 1.2; } else if (k === 'reload') this.rt = this.rd = d; else this.act[k].reset().setEffectiveWeight(5).play(); }
  down() { this.act.aim.stop(); this.set('death', 1.15); this.rt = 0; this.bones.hand_r.attach(this.gun); if (this.rig) this.bones.spine_03.attach(this.rig); if (this.shield) this.shield.visible = false; }
  up() { this.act.death.stop(); this.base = null; this.act.aim.reset().setEffectiveWeight(6).play(); this.g.add(this.gun); this.gun.scale.setScalar(1); Object.assign(this.p, this.a.pos); }
  update(dt, scan) {
    const a = this.a, p = this.p, k = Math.min(1, dt * 18), B = this.bones; for (const q of ['x', 'y', 'z']) p[q] += (a.pos[q] - p[q]) * k; this.g.position.set(p.x, p.y, p.z); this.g.rotation.y = a.yaw; let sp = 0;
    if (a.alive) { const f = { x: -Math.sin(a.yaw), z: -Math.cos(a.yaw) }, dir = a.vel.x * f.x + a.vel.z * f.z < -.3 ? -1 : 1; sp = Math.hypot(a.vel.x, a.vel.z); if (!a.onGround && a.vel.y < -2) this.set('jump'); else if (sp > 5.6) this.set('sprint', dir * sp / 6.4); else if (sp > 2.4) this.set('run', dir * sp / 4.6); else if (sp > .35) this.set('walk', dir * sp / 1.5); else this.set('idle'); }
    this.mx.update(dt); this.kick = Math.max(0, this.kick - dt * 6); this.hot -= dt; if (this.rt > 0) this.rt -= dt;
    if (a.alive) {
      if (this.wi !== a.wi) this.setGun(a.wi); const aiming = !a.calm && (this.hot > 0 || a.ai?.vis) || a.ai?.state === 'fight', L = aiming ? 0 : sp > 5 ? 1 : a.ai?.state === 'idle' ? .8 : .25; this.low += (L - this.low) * Math.min(1, dt * 7); const pt = a.pitch * (1 - this.low);
      B.spine_02?.rotateX(-pt * .3); B.spine_03?.rotateX(-pt * .35); B.spine_02?.rotateY(-.42); B.neck_01?.rotateY(.36); B.neck_01?.rotateX(-pt * .3);
      const G = GUNS[this.wi], rp = this.rt > 0 ? 1 - this.rt / this.rd : -1, r = rp >= 0 ? Math.sin(rp * Math.PI) : 0, g = this.gun; this.g.updateMatrixWorld(true); pos(B.spine_03, tv); this.g.worldToLocal(tv); if (this.rig) { this.rig.position.copy(tv); this.rig.rotation.x = -pt * .5; } if (this.shield) { this.shield.visible = a.guard > 0; const dn = a.blind > 0 ? 1 : 0; this.shield.position.y += (1.02 - dn * .5 - this.shield.position.y) * Math.min(1, dt * 8); this.shield.rotation.x += ((dn ? .7 : 0) - this.shield.rotation.x) * Math.min(1, dt * 8); }
      eu.set(pt - this.low * .62 + this.kick * .07 + r * .12, this.low * .55, r * -.35); g.quaternion.setFromEuler(eu); pA.set(...G.tp); pA.z += this.kick * .045; pA.y -= this.low * .10 + r * .05; pA.x -= this.low * .02; pA.applyAxisAngle(X, pt); g.position.copy(tv).add(pA); g.updateMatrixWorld(true); holdGun(B, g, G, this.ref, rp);
    }
    this.ghost.visible = !!scan && a.alive; if (!a.alive && a.downT > 4.5) this.g.position.y -= (a.downT - 4.5) * .5;
  }
  dispose() { this.scene.remove(this.g); this.mx.stopAllAction(); this.g.traverse(o => { if (o.isMesh && o !== this.ghost) o.material.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); }); this.ghost.material.dispose(); }
}

/** 只留下手臂的三角形（依蒙皮權重），第一人稱用；同一個模型只算一次 */
const ARM = /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/;
function armsOnly(mesh) {
  const g = mesh.geometry; if (!g.userData.arms) { const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ok = mesh.skeleton.bones.map(b => ARM.test(b.name)), keep = new Uint8Array(si.count), out = [], ix = g.index.array; for (let i = 0; i < si.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (ok[si.getComponent(i, k)]) w += sw.getComponent(i, k); keep[i] = w > .6; } for (let i = 0; i < ix.length; i += 3) if (keep[ix[i]] && keep[ix[i + 1]] && keep[ix[i + 2]]) out.push(ix[i], ix[i + 1], ix[i + 2]); const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(out); g.userData.arms = n; }
  mesh.geometry = g.userData.arms;
}

/** 第一人稱：自己角色的手臂加上高細節的槍 */
export class ViewModel {
  constructor() {
    this.s = new THREE.Scene(); this.c = new THREE.PerspectiveCamera(56, 1, .02, 10); this.s.add(this.hemi = new THREE.HemisphereLight(0xa9bddc, 0x2a2724, 1.1)); const k = new THREE.DirectionalLight(0xdce8ff, 1.7); k.position.set(-1, 2, 1.4); this.s.add(k); const r = new THREE.DirectionalLight(0xff4f9a, .9); r.position.set(2, .4, -.6); this.s.add(r); this.pt = new THREE.PointLight(0xffffff, 0, 3); this.pt.position.set(.1, .1, -.8); this.s.add(this.pt);
    this.h = new THREE.Group(); this.s.add(this.h); this.m = []; for (let i = 0; i < 3; i++) this.addGun(i);
    this.rig = new THREE.Group(); this.s.add(this.rig); this.kick = this.bob = this.sx = this.sy = this.ads = this.t = this.ry = 0; this.back = 8;
  }
  setOp(o) {
    if (this.op === o.id) return; this.op = o.id; if (this.arm) { this.rig.remove(this.arm); freeze(this.arm); } const gltf = ready[o.id], m = this.arm = skin(SkeletonUtils.clone(gltf.scene), o.color, false); this.ref = handRef(gltf); m.traverse(o => { if (o.isSkinnedMesh) { o.frustumCulled = false; armsOnly(o); } }); m.rotation.y = Math.PI; this.rig.add(m); const mx = new THREE.AnimationMixer(m); mx.clipAction(clip('Pistol_Idle_Loop')).play(); mx.update(0); this.B = bonesOf(m);
    // 肩膀放在鏡頭下方偏前，手才搆得到護木
    this.rig.position.set(0, 0, 0); this.rig.updateMatrixWorld(true); const l = pos(this.B.upperarm_l, V3()), r = pos(this.B.upperarm_r, V3()); this.rig.position.set(.085, -.275, -.19).sub(l.add(r).multiplyScalar(.5));
  }
  addGun(i) { const g = this.m[i] = gunModel(GUNS[i].id, WEAPONS[i].color, false); g.userData.cells = []; g.traverse(o => { if (/^Cell_\d+$/.test(o.name)) g.userData.cells.push(o); }); g.userData.cells.sort((a, b) => a.name.slice(5) - b.name.slice(5)); g.visible = false; this.h.add(g); }
  /** 解鎖的槍用到才下載；false 代表下載失敗 */
  async needGuns(L) { const R = await Promise.all(L.map(async i => { if (this.m[i]) return true; if (!await need([GUNS[i].id])) return false; if (!this.m[i]) this.addGun(i); return true; })); return R.every(Boolean); }
  /** 換上配件模型 */
  setMods(mods) {
    this.m.forEach((g, i) => { const id = mods?.[WEAPONS[i].id] || null; if (g.userData.mod === id) return; g.userData.part?.traverse(o => o.isMesh && o.geometry.dispose()); g.userData.part?.removeFromParent(); g.userData.mod = id; const p = g.userData.part = modModel(i, id, WEAPONS[i].color); if (p) g.add(p); });
  }
  /** 把槍（含配件）拍到畫布上，選裝畫面用。借用主畫面的繪圖器，拍完就還 */
  photo(R, wi, mod, cv) {
    const P = this.ps ||= (() => { const s = new THREE.Scene(), h = new THREE.HemisphereLight(0xbfd0ea, 0x30343c, 1.5), k = new THREE.DirectionalLight(0xffffff, 3.2), r = new THREE.DirectionalLight(0x8fc8ff, 1.6); k.position.set(1.4, 2, .6); r.position.set(-.6, .5, -2); s.add(h, k, r); return { s, c: new THREE.PerspectiveCamera(20, 2, .1, 10) }; })();
    P.s.environment = this.s.environment; P.s.environmentIntensity = 1.1; const g = this.m[wi].clone(true); g.children.filter(o => o !== g.children[0]).forEach(o => g.remove(o)); g.visible = true; g.traverse(o => { o.visible = true; }); const part = modModel(wi, mod, WEAPONS[wi].color); if (part) g.add(part); P.s.add(g);
    const b = new THREE.Box3().setFromObject(this.m[wi].children[0]), w = cv.width, h = cv.height; g.position.set(0, 0, 0); g.updateMatrixWorld(true); b.setFromObject(g); const c = b.getCenter(V3()), sz = b.getSize(V3()), t = Math.tan(10 * Math.PI / 180); P.c.aspect = w / h; const d = Math.max(sz.z * .5 / (t * w / h), sz.y * .5 / t) * 1.12 + sz.x; P.c.position.set(c.x + d * .96, c.y + d * .16, c.z - d * .24); P.c.lookAt(c); P.c.updateProjectionMatrix();
    const pr = R.getPixelRatio(), v = R.getViewport(new THREE.Vector4()), H = R.domElement.height, vw = w / pr, vh = h / pr; R.setScissorTest(true); R.setViewport(0, H / pr - vh, vw, vh); R.setScissor(0, H / pr - vh, vw, vh); const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.setClearColor(0x10161f, 1); R.clear(); R.render(P.s, P.c); const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(R.domElement, 0, 0, w, h, 0, 0, w, h); R.setClearColor(cc, ca); R.setScissorTest(false); R.setViewport(v); P.s.remove(g); part?.traverse(o => o.isMesh && o.geometry.dispose());
  }
  fire(w) { this.kick = w.kick; this.back = 9 - w.kick * 2.6; this.pt.color.set(w.color); this.pt.intensity = 3; }
  update(dt, a, w, look) {
    this.t += dt; const G = GUNS[a.wi]; this.m.forEach((m, i) => { m.visible = i === a.wi; }); const st = a.ws[a.wi]; this.kick = Math.max(0, this.kick - dt * this.back); this.pt.intensity *= Math.exp(-dt * 22); const sp = Math.hypot(a.vel.x, a.vel.z) * (a.onGround ? 1 : .2); this.bob += dt * sp * 1.75;
    this.ads += ((a.ads ? 1 : 0) - this.ads) * Math.min(1, dt * 12); this.sx += (Math.max(-.05, Math.min(.05, look.x * -.6)) - this.sx) * Math.min(1, dt * 10); this.sy += (Math.max(-.04, Math.min(.04, look.y * .6)) - this.sy) * Math.min(1, dt * 10);
    let rx = 0, ry = 0, rz = 0, dy = 0, rp = -1; if (st.reload > 0) { rp = 1 - st.reload / w.reload; const r = Math.sin(rp * Math.PI); rz = -.32 * r; rx = .16 * r; ry = .18 * r; dy = -.02 * r; } if (a.sw > 0) { dy -= .32 * a.sw / .4; rx -= .5 * a.sw / .4; } if (a.sprint) { ry += .55; rx -= .22; dy -= .03; } if (a.mantle) dy -= .2; if (this.toss > 0) this.toss -= dt; if (this.hold || this.toss > 0) { dy -= .13; rz += .3; } if (!a.alive) dy -= 1; const e = Math.min(1, dt * 11); this.ry += (ry - this.ry) * e; this.rx = (this.rx || 0) + (rx - (this.rx || 0)) * e; this.rz = (this.rz || 0) + (rz - (this.rz || 0)) * e; this.dy = (this.dy || 0) + (dy - (this.dy || 0)) * e;
    const A = this.ads, k = Math.min(1, sp / 6) * (1 - A * .8), br = Math.sin(this.t * 1.6) * .0022 * (1 - A); this.h.position.set(G.fp[0] * (1 - A) + Math.sin(this.bob) * .012 * k + this.sx, G.fp[1] * (1 - A) - G.ads * A - Math.abs(Math.cos(this.bob)) * .012 * k + this.dy + this.sy + br, G.fp[2] + this.kick * .055 + A * .10); this.h.rotation.set(this.kick * .055 * (1 - A * .6) + this.rx, this.ry + this.sx * 1.2 * (1 - A), this.rz - this.sx * 1.5 * (1 - A));
    this.s.updateMatrixWorld(true); if (this.B) holdGun(this.B, this.h, G, this.ref, rp);
    this.m[a.wi].userData.cells.forEach((c, i, L) => { c.visible = st.ammo > i * w.mag / L.length; });
  }
}

/** 藏在場景裡的樣本：讓著色器事先編好並一直留著，敵人全滅後再出場也不會頓一下 */
export function warmUp(R, scene, cam, name) {
  const g = new THREE.Group(); g.add(skin(SkeletonUtils.clone(ready[name].scene), 0xffffff), gunModel('gun_pulse_low', 0xffffff)); g.position.y = -80; scene.add(g); R.compile(g, cam, scene); g.visible = false; return g;
}
