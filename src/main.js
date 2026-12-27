// 開機、選單、故事與對戰流程、主迴圈
import { applyKeys, editKeys } from './keys.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { World } from './sim/world.js';
import { WEAPONS, OPS, DIFFS, FOES } from './sim/data.js';
import { P, wrap, aimDir } from './sim/geo.js';
import { LevelView } from './gfx/level.js';
import { ActorView, ViewModel, need, have, warmUp, GUN_FILES, MOBILE } from './gfx/actors.js';
import { initFX, updateFX, beam, flash, spark, hitPulse } from './gfx/fx.js';
import { SFX, audioUnlock, prepare } from './gfx/audio.js';
import { initGadgets, updateGadgets, clearGadgets, preview, bang, dashStart, dashMe, dashFeel } from './gfx/gadgets.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { makeTour } from './tour.js';
import { initMech, buildMech, clearMech, updateMech, mechPoint, makeRig, DroneView } from './gfx/mech.js';
import ch01 from './levels/ch01.js';
import ch02 from './levels/ch02.js';
import ch03 from './levels/ch03.js';
import ch04 from './levels/ch04.js';
import ch05 from './levels/ch05.js';
import ch06 from './levels/ch06.js';
import ch07 from './levels/ch07.js';
import ch08 from './levels/ch08.js';
import ch09 from './levels/ch09.js';
import ch10 from './levels/ch10.js';
import ch11 from './levels/ch11.js';
import ch12 from './levels/ch12.js';

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), Q = new URLSearchParams(location.search), TEST = Q.has('test');
const CHAPTERS = [ch01, ch02, ch03, ch04, ch05, ch06, ch07, ch08, ch09, ch10, ch11, ch12], PLAY = CHAPTERS, ARENAS = [ch01, ch03];

/* ---------- 設定與存檔 ---------- */
const S = Object.assign({ sens: 1, tsens: 1, inv: false, assist: MOBILE ? 1 : 0, auto: false, lefty: false, shake: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1, flash: matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1, fs: 1, vol: .7, gun: 0, keys: {}, q: MOBILE ? 1 : 2, diff: 'normal', op: 'seven', done: {}, shards: {}, cps: {} }, (() => { try { return JSON.parse(localStorage.getItem('ng2') || '{}'); } catch (e) { return {}; } })()); S.touch = MOBILE;
if (!(S.ver >= 2)) { if (MOBILE) { S.assist = 1; S.auto = false; } S.ver = 2; try { localStorage.setItem('ng2', JSON.stringify(S)); } catch (e) { } }   // 手機預設改為：瞄準輔助開、自動開火關。舊存檔也套用一次，之後照使用者的選擇
if ('cp' in S) { if (S.cp) S.cps = { ch01: S.cp }; delete S.cp; }   // 舊版只記一章的檢查點
const save = () => { try { localStorage.setItem('ng2', JSON.stringify(S)); } catch (e) { } };

/* ---------- 畫面 ---------- */
const R = new THREE.WebGLRenderer({ antialias: !MOBILE, powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); $('#view').append(R.domElement); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = !MOBILE; R.shadowMap.type = THREE.PCFSoftShadowMap; R.autoClear = false; R.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1, .05, 600); cam.rotation.order = 'YXZ'; let comp = null, bloom = null, vm = null, view = null, viewId = null; const views = new Map(), hud = new Hud(); initFX(scene); initMech(scene); ActorView.rig = makeRig; queueMicrotask(() => torch(false));
function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, [1, MOBILE ? 1.35 : 1.25, 2][S.q])); R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (vm) { vm.c.aspect = w / h; vm.c.fov = w / h < 1 ? 75 : 56; vm.c.updateProjectionMatrix(); } if (S.q === 2 && !comp) { comp = new EffectComposer(R); comp.addPass(new RenderPass(scene, cam)); comp.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .32, .55, .92)); comp.addPass(new OutputPass()); } if (comp) { comp.setPixelRatio(R.getPixelRatio()); comp.setSize(w, h); } }
addEventListener('resize', resize);
const inp = new Input(R.domElement, S);

/* ---------- 流程 ---------- */
let W = null, state = 'load', paused = false, shake = 0, fov = 74, deadT = 0, step = 0, dwell = 0, last = null, dimK = 0, expo0 = 1; const marks = [];
const show = id => { $$('.scr').forEach(e => e.classList.toggle('hide', e.id !== id)); };
const wait = ms => new Promise(r => setTimeout(r, ms));
function clear() { if (dimK) { dimK = 0; R.toneMappingExposure = expo0; view?.setDim?.(0); } for (const v of views.values()) v.dispose(); views.clear(); for (const m of marks) scene.remove(m.o); marks.length = 0; for (const m of items.values()) scene.remove(m); items.clear(); for (const m of fields.values()) scene.remove(m); fields.clear(); clearGadgets(); clearMech(); steps.clear(); hud.reset(); }
async function setLevel(L) { if (viewId === L.id) return; if (view) view.dispose(); view = new LevelView(L, R, MOBILE); viewId = L.id; view.attach(scene, R); SFX.air(!!view.L.rain); vm.s.environment = view.env; vm.s.environmentIntensity = .9; }
/** 這一場會出現的角色：先載入，並預先編譯，出場時才不會頓一下 */
const FOE_FILES = ['trooper', 'rusher', 'marksman', 'raincut'], warm = new Set();
function filesOf(L) { const k = new Set(); for (const s of L.mission) { for (const e of [...(s.spawn || []), ...(s.waves || []).flatMap(w => w.spawn || []), ...(s.each || []).flat(), ...(s.phases || []).flatMap(q => q.spawn || [])]) k.add(e[0]); if (s.free) k.add('worker'); (s.pool || []).forEach(p => k.add(p)); if (typeof s.ally === 'function') for (const n of ['neon', 'ghost', 'crow']) k.add('=' + n); else if (s.ally) k.add('=' + s.ally); } return [...new Set([...k].filter(n => !FOES[n]?.fly).map(n => n[0] === '=' ? n.slice(1) : FOES[n].model || n))]; }
async function cast(o) {
  const names = o.mode === 'story' ? [...new Set([o.op || 'seven', ...filesOf(o.level)])] : Object.keys(OPS); if (!await need(names)) return false;
  const fresh = names.filter(n => !warm.has(n)); if (!warm.size) { await wait(0); warmUp(R, scene, cam, names[0]); } for (const n of fresh) { warm.add(n); have(n).scene.traverse(m => { if (m.isMesh) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m.material[k]) R.initTexture(m.material[k]); }); } return true;
}
async function begin(o) {
  audioUnlock(); last = o; $('#fade').classList.add('on'); await wait(MOBILE || TEST ? 60 : 450); clear(); await setLevel(o.level); expo0 = R.toneMappingExposure; W = null; const pend = []; if (!await cast(o)) { $('#fade').classList.remove('on'); toMenu(); $('#loadT').textContent = ''; return alert('角色模型載入失敗，請檢查網路後再試一次'); } vm.setOp(OPS[o.op] || OPS.seven);
  const fav = S.fav || [0, 0, 0], w = new World({ ...o, choices: S.choices, mirror: { wi: fav.indexOf(Math.max(...fav)) }, emit: (n, d) => (W ? on[n]?.(d) : pend.push([n, d])) }); W = w; buildMech(o.level, view, o.mode === 'story'); if (o.step) {   // 從檢查點開始：把前面步驟留下的狀態補回來
    w.step = o.step - 1; for (const a of w.actors.slice()) if (a.foe || a.ally) w.remove(a); pend.length = 0; w.S = null; w.cp = null; let al = null, civ = []; const M = o.level.mission, val = f => typeof f === 'function' ? f(w.choices) : f;
    view.power(false); for (let k = 0; k < o.step; k++) { const q = M[k]; if (q.when && !q.when(w.choices)) continue; if (q.cp) w.cp = q.cp; if (q.unlock != null) w.locked = w.locked.filter(x => x !== q.unlock); if (q.event === 'power') view.power(true); if (q.ally) al = val(q.ally); if (q.leave2 && val(q.leave2) === al) al = null; if (q.free) civ = q.free; if (q.civ === false) civ = []; }
    for (const a of w.actors) pend.push(['add', a]); w.revive(w.me, M[o.step].cp || w.cp); if (al) w.addAlly(al); if (civ.length && M[o.step].civ !== false) for (const c of civ) { const a = w.addCiv(c); w.toMe(a); } w.nextStep();
  } else view.power(o.mode !== 'story'); for (const [n, d] of pend) on[n]?.(d);
  inp.reset(w.me.yaw); inp.on = true; state = 'play'; paused = false; show(null); document.body.classList.add('playing'); $('#hud').classList.remove('hide'); if (o.mode === 'story' && !o.step) hud.toast(`第 ${o.level.no} 章　${o.level.title}`, 4); else if (o.mode === 'tdm') hud.toast('先拿 40 次擊倒', 2.5);
  if (!MOBILE && !TEST) R.domElement.requestPointerLock?.()?.catch?.(() => { }); await wait(80); $('#fade').classList.remove('on');
}
function story(L = ch01, from = 0) { begin({ level: L, mode: 'story', diff: S.diff, op: 'seven', step: from }); }
function toMenu(id = 'menu') { inp.on = false; state = 'menu'; clear(); W = null; document.body.classList.remove('playing', 'canuse'); $('#hud').classList.add('hide'); document.exitPointerLock?.(); { const c = PLAY.filter(c => S.cps[c.id] && c.mission[S.cps[c.id]]).pop(), n = PLAY.find(c => !S.done[c.id]); $('#storyS').textContent = c ? `繼續第 ${c.no} 章：${c.mission[S.cps[c.id]].title}` : n ? `第 ${n.no} 章　${n.title}` : '目前的章節都完成了'; } build(); show(id); }
function pause(v) { if (state !== 'play') return; paused = v; inp.on = !v; inp.nade = null; inp.mouse = inp.fireHeld = false; $('#retry').classList.toggle('hide', W.mode !== 'story'); if (v) { show('pause'); document.exitPointerLock?.(); } else { show(null); if (!MOBILE && !TEST) R.domElement.requestPointerLock?.()?.catch?.(() => { }); } }
/** 劇情抉擇：時間停住，選好才繼續 */
function openChoice(s) {
  if (!W || W.S !== s) return; if (W.step < 1) { const m = W.me; cam.position.set(m.pos.x, camY = m.pos.y + P.eye, m.pos.z); cam.rotation.set(0, inp.i.yaw, 0); cam.fov = 74; cam.updateProjectionMatrix(); if (view.level.lock) view.litTo = .24; } state = 'choice'; inp.on = false; inp.mouse = inp.fireHeld = false; document.exitPointerLock?.(); $('#choT').textContent = s.title; $('#choD').textContent = s.ask; const n = Object.keys(S.shards).length;
  $('#choL').replaceChildren(...s.opts.map(o => { const b = document.createElement('button'), no = o.need && n < o.need; b.className = 'cho'; b.disabled = !!no; b.innerHTML = `<b>${o.t}</b><small>${no ? `需要 ${o.need} 個資料碎片，目前 ${n} 個` : o.d}</small>`; b.onclick = () => { state = 'play'; inp.on = true; show(null); SFX.ui(); if (!MOBILE && !TEST) R.domElement.requestPointerLock?.()?.catch?.(() => { }); W.pick(o.k); }; return b; })); show('choice');
}
function retry(easier) { if (easier) { S.diff = S.diff === 'hard' ? 'normal' : 'story'; save(); W.D = DIFFS[S.diff]; } W.retry(); inp.reset(W.me.yaw); hud.reset(); hud.objective(W.S.title); state = 'play'; paused = false; inp.on = true; show(null); if (!MOBILE && !TEST) R.domElement.requestPointerLock?.()?.catch?.(() => { }); }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && state === 'play' && !paused && !MOBILE && !TEST) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !paused) pause(true); });
addEventListener('keydown', e => { if (e.code === 'Escape' && paused && state === 'play') pause(false); });

/* ---------- 規則核心發生的事 → 畫面與聲音 ---------- */
const V = (p, y = 0) => new THREE.Vector3(p.x, p.y + y, p.z), items = new Map(), fields = new Map(), steps = new Map(), METAL = /^(metal|corr|rail|crate|paint|panel)$/, IN1 = p => p.x > -34 && p.x < -4 && p.z > -20 && p.z < 22 && p.y < 9, INSIDE = p => (view?.level.inside || IN1)(p);
const surf = p => view.level.surf ? view.level.surf(p) : INSIDE(p) ? (p.y > .4 ? 'metal' : 'dry') : p.x > 59 && Math.abs(p.z) < 6 ? 'metal' : p.y > 3 || (Math.abs(p.z) > 30 && p.x > 7 && p.x < 41) ? 'dry' : 'wet';
/** 腳步聲：依走過的距離觸發，聽得出敵人從哪邊來 */
function footsteps() { for (const a of W.actors) { let s = steps.get(a); if (!s) steps.set(a, s = { x: a.pos.x, z: a.pos.z, d: 0, air: 0 }); const m = Math.hypot(a.pos.x - s.x, a.pos.z - s.z); s.x = a.pos.x; s.z = a.pos.z; if (!a.alive || m > 2 || a.fly) continue; if (!a.onGround) { s.air = Math.max(s.air, -a.vel.y); continue; } if (s.air > 4 && a.isMe) SFX.land(Math.min(1, s.air / 12)); s.air = 0; if (a.dash) continue; const run = Math.hypot(a.vel.x, a.vel.z) > 5; if ((s.d += m) > (run ? 2.1 : 1.65)) { s.d = 0; SFX.step(surf(a.pos), a.isMe ? null : a.pos, run); } } }
const on = {
  add(a) { if (!a.isMe) views.set(a, a.fly ? new DroneView(scene, a) : new ActorView(scene, a)); }, remove(a) { views.get(a)?.dispose(); views.delete(a); },
  shot({ a, w, wi, ends }) {
    if (a.isMe) { (S.fav ||= [0, 0, 0])[wi]++; }
    const v = views.get(a), from = a.isMe ? new THREE.Vector3(.14, -.13, -.75).applyMatrix4(cam.matrixWorld) : v?.muzzle ? v.muzzle.getWorldPosition(new THREE.Vector3()) : V(a.pos, 1.4), c = a.foe ? a.foe.glow : a.isMe ? w.color : a.team === 1 ? 0x6fd0ff : 0xff8a5a;
    flash(from, c, a.isMe ? .1 : [.4, .6, .55][wi]); ends.forEach((e, i) => { const to = new THREE.Vector3(e.x, e.y, e.z); if (w.pellets < 3 || i % 2 === 0) beam(from, to, c, wi); if (e.hit) spark(to, 0xffffff, .22); else if (e.n?.hit) { spark(to, 0xffd9a0, .2); if (i % 4 === 0 && (a.isMe || Math.random() < .5)) SFX.impact(METAL.test(e.n.hit.m) ? 'metal' : 'wall', to); } });
    if (a.isMe) { vm.fire(w); shake = Math.min(1, shake + w.kick * .16); fov += w.kick * .5; inp.i.pitch = Math.min(1.45, inp.i.pitch + w.kick * (a.ads ? .0035 : .006)); SFX.fire(wi); } else { v?.once('fire', .3); SFX.fire(wi, from); }
  },
  hit({ a, t, d, head, kill, shield }) { if (!t.isMe) { hitPulse(t.pos, d > 0 ? 0xffffff : 0x7fa8ff, .14); if (d > 14 && !t.foe?.boss) views.get(t)?.once('hurt'); } if (a?.isMe && t !== a) { hud.hit(t, d, head, kill, WEAPONS[a.wi]); if (!kill) SFX.hit(d > 0 ? head ? 'head' : shield ? 'shield' : 'body' : 'none', a.wi); else SFX.kill(head); } if (t.isMe && d > 0) { hud.hurt(a, t, d); shake = Math.min(1.4, shake + .2 + d / 60); SFX.hurt(); } },
  down({ t, a }) { views.get(t)?.down(); if (W.mode === 'tdm') hud.feed(a, t); if (t.isMe) { deadT = 0; inp.mouse = inp.fireHeld = false; } },
  revive(a) { views.get(a)?.up(); if (a.isMe) inp.reset(a.yaw); }, reload(a) { SFX.reload(a.wi, WEAPONS[a.wi].reload, a.isMe ? null : a.pos); if (!a.isMe) views.get(a)?.once('reload', WEAPONS[a.wi].reload); }, switch(a) { if (a.isMe) SFX.draw(a.wi); },
  ability(a) { if (a.dash) { dashStart(a, a.isMe ? null : views.get(a), a.foe ? a.foe.glow : a.team === 1 ? 0x58c8ff : 0xff6a4a); SFX.dash(a.isMe ? null : a.pos); if (a.isMe) { dashMe(a); fov += S.shake > 0 ? 24 : 6; } } else if (a.isMe) SFX.skill(); },
  throw(n) { if (n.a.isMe) { SFX.toss(); vm.toss = .45; } else SFX.toss({ ...n.a.pos }); }, bounce({ n, v }) { SFX.bounce({ ...n.pos }, v); }, smoke(c) { SFX.smoke(c); }, flash({ pos }) { bang(pos); SFX.bang(pos); }, blind({ a, t }) { if (a.isMe) SFX.blind(t); else views.get(a)?.once('hurt'); },
  block({ a, t, broke }) { const s = Math.sin(t.yaw), c = Math.cos(t.yaw), p = V({ x: t.pos.x - s * .7, y: t.pos.y, z: t.pos.z - c * .7 }, 1.1); spark(p, 0x8fe8ff, broke ? 1.2 : .5); SFX.impact('metal', p); if (a?.isMe) { hud.hit(t, 0, false, false, WEAPONS[a.wi]); if (broke) hud.toast('盾牌破了', 1.2); else if (!S.tipShield) { S.tipShield = 1; save(); hud.toast('正面打不穿：繞背、打腳或丟閃光彈', 3); } } },
  zap({ a, h }) { if (!a.isMe) { if (Math.hypot(a.pos.x - W.me.pos.x, a.pos.z - W.me.pos.z) < 40) { flash(V(a.pos, 1), h?.kind === 'vent' ? 0xffa050 : 0x9fd8ff, .8); for (let i = 0; i < 3; i++) spark(V(a.pos, .6 + i * .4), h?.kind === 'vent' ? 0xffa050 : 0xbfe6ff, .4); } return; } shake = 1.2; const p = V(a.pos, 1); flash(p, h?.kind === 'train' ? 0xffe2b0 : 0x9fd8ff, 1.4); SFX.zap?.(); }, ring({ a, pos }) { SFX.charge(pos); setTimeout(() => { if (W?.actors.includes(a) && a.alive) { SFX.boom?.(pos); shake = Math.min(1.2, shake + .5); } }, 950); },
  point({ p, n }) { mechPoint(p); SFX.boom?.({ x: p.at[0], y: 1, z: p.at[2] }); }, switch2(w) { SFX.ui(); if (!w.note) hud.toast(w.toast || w.verb + '：完成', 1.8); if (w.pour) SFX.charge({ x: w.pour.x0, y: 4, z: w.pour.z0 }); },
  pour(p) { const q = { x: (p.x0 + p.x1) / 2, y: 1, z: (p.z0 + p.z1) / 2 }; SFX.boom?.(q); SFX.gust?.(); flash(V(q), 0xff8a30, 1.1); shake = Math.min(1.2, shake + .6); for (let i = 0; i < 10; i++) spark(new THREE.Vector3(p.x0 + Math.random() * (p.x1 - p.x0), .4 + Math.random(), p.z0 + Math.random() * (p.z1 - p.z0)), 0xffb050, .6); },
  blown(a) { const p = { ...a.pos }; SFX.gust?.(p); if (!W.blownTold || W.time - W.blownTold > 4) { W.blownTold = W.time; hud.toast('敵人被風吹下去了', 1.8); } },
  aid({ w, boss }) { const o = new THREE.Vector3(w.at[0], 1.7, w.at[2]), to = w.fx === 'guard' ? V(W.me.pos, 1.1) : boss ? V(boss.pos, 1.3) : V(W.me.pos, 1.1); SFX.charge?.({ x: o.x, y: 1, z: o.z }); flash(o, w.c || 0xbfe4ff, 2.4); for (let i = 0; i < 6; i++) { const q = o.clone().add(new THREE.Vector3(Math.random() - .5, Math.random() - .3, Math.random() - .5).multiplyScalar(1.4)); beam(q, to, w.c || 0xbfe4ff, 1); spark(q, w.c || 0xbfe4ff, .4); } flash(to, w.c || 0xbfe4ff, 1.6); },
  uncouple(z) { if (!z) return; SFX.boom?.({ x: z.x, y: 0, z: 0 }); shake = Math.min(1.2, shake + .7); for (let i = 0; i < 12; i++) spark(new THREE.Vector3(z.x - 1 + Math.random(), .1 + Math.random() * .4, -1.4 + Math.random() * 2.8), 0xffb050, .6); },
  seen() { hud.toast('被發現了', 1.8); }, sneak(k) { hud.toast(k ? '全程沒被發現：後面的保全部隊會少一半' : '他們知道你來了：後面會有完整的保全部隊', 3.6); }, gates() { }, wind() { hud.toast('強風來襲！躲到擋風的東西後面', 1.8); SFX.gust?.(); }, fell() { hud.toast('差點掉下去', 1.4); SFX.hurt(); shake = 1; },
  yield(a) { SFX.kill(false); hud.toast(`${a.name} 停手了`, 2); },
  telegraph({ a, t }) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: .8, depthWrite: false })); scene.add(m); marks.push({ o: m, a, t }); SFX.charge({ ...a.pos }); },
  objective(s) { hud.objective(s.title); if (W?.mode === 'story' && W.step > 0) { S.cps[W.level.id] = W.step; save(); SFX.ui(); } if (s.event === 'power') view.power(true); if (s.boss) hud.toast(s.boss, 2.4); }, say(l) { hud.say(l); },
  choice(s) { hud.toast(''); setTimeout(() => openChoice(s), TEST ? 0 : (s.wait || .5) * 1000); }, picked({ key, k }) { (S.choices ||= {})[key] = k; save(); },
  go() { camY = W.me.pos.y + P.eye; inp.reset(W.me.yaw); $('#fade').classList.add('on'); setTimeout(() => $('#fade').classList.remove('on'), 350); }, late() { hud.toast('時間到了', 2); SFX.hurt(); shake = 1.4; },
  phase({ a }) { hitPulse(a.pos, 0xffffff, .4); flash(V(a.pos, 1.2), a.foe.glow, 2.4); SFX.charge(a.pos); shake = Math.min(1.2, shake + .5); hud.toast(`${a.name} 改變了戰法`, 1.6); },
  pickup({ a, i }) { if (!a.isMe) return; SFX.pickup(); if (i.type === 'med') hud.toast('生命 +40', 1); else { S.shards[W.level.id] = true; save(); hud.toast('找到資料碎片', 2); hud.say([['零七', i.text]]); } },
  over({ win, team }) { state = 'end'; inp.on = false; const L = W.level, s = W.stats, st = W.mode === 'story'; const En = st && L.endings?.[W.choices.end]; if (st && (En?.say || L.outro)) hud.say(En?.say || L.outro); const t0 = performance.now(), fin = () => { if (state !== 'end') return; if (st && (hud.q.length || hud.sayT > 0) && performance.now() - t0 < 22000) return setTimeout(fin, 250); document.body.classList.remove('playing', 'canuse'); document.exitPointerLock?.(); $('#endT').textContent = En ? En.t : st ? `第 ${L.no} 章　完成` : team === 0 ? '平手' : win ? '勝利' : '落敗'; $('#endD').textContent = En ? `${En.d}　（資料碎片 ${Object.keys(S.shards).length} / 12）` : st ? `${L.quote || ''}${L.next ? '下一章：' + L.next : ''}` : `${W.teams[0]} 比 ${W.teams[1]}`; const rows = [['擊倒', s.downs], ['命中率', s.shots ? Math.round(100 * s.hits / s.shots) + '%' : '—'], ['爆頭', s.heads], ['倒下', s.deaths], ['時間', `${Math.floor(s.time / 60)} 分 ${Math.floor(s.time % 60)} 秒`]]; if (st) rows.push(['資料碎片', S.shards[L.id] ? '已找到' : '還沒找到']); $('#endS').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); const nx = st && PLAY[PLAY.indexOf(L) + 1]; $('#endA').textContent = nx ? `前往第 ${nx.no} 章` : st ? '再玩一次' : '再來一場'; $('#endA').onclick = () => nx ? story(nx) : begin({ ...last, step: 0 }); show('end'); }; setTimeout(fin, 1200); if (st) { S.done[L.id] = true; delete S.cps[L.id]; save(); } },
};

/* ---------- 瞄準輔助：準心附近有敵人時變慢、輕輕跟著；手機可自動開火 ---------- */
function assist(dt) {
  const o = { slow: 1, dyaw: 0, dpitch: 0, auto: false }, me = W.me, w = WEAPONS[me.wi]; if (!me.alive) return o; const e = W.eye(me), d = aimDir(inp.i.yaw, inp.i.pitch), r = W.trace(me, e, d, w.range), foe = !!r.hit && !W.smoked(e, { x: r.hit.pos.x, y: r.hit.pos.y + 1.3, z: r.hit.pos.z }); $('#cross').classList.toggle('foe', foe);
  dwell = foe ? dwell + dt : Math.max(0, dwell - dt * 3); if (S.auto && MOBILE && foe && r.t < (w.pellets > 1 ? 13 : 75) && dwell > (me.wi === 2 ? .2 : .07)) o.auto = !(r.hit.protect > 0);
  if (!S.assist) return o; let best = null, bs = .13 * w.assist; for (const a of W.actors) { if (a.team === me.team || !a.alive || a.calm) continue; const x = a.pos.x - e.x, z = a.pos.z - e.z, y = a.pos.y + 1.2 - e.y, L = Math.hypot(x, z); if (L > 60 || L < 1) continue; const dy = wrap(Math.atan2(-x, -z) - inp.i.yaw), dp = Math.atan2(y, L) - inp.i.pitch, q = Math.hypot(dy, dp * .8), lim = Math.max(.05, Math.min(.13, 1.5 / L)) * (1 + S.assist * .3); if (q < lim && q < bs && W.sees(e, { x: a.pos.x, y: a.pos.y + 1.2, z: a.pos.z }, me.team)) { bs = q; best = [dy, dp, q / lim]; } }
  if (best) { const k = S.assist * (1 - best[2] * .5); o.slow = 1 - .4 * Math.min(1, k); const act = Math.hypot(inp.look.x, inp.look.y) > 1e-4 || Math.hypot(inp.i.mx, inp.i.mz) > .1 || o.auto; if (act && best[2] > .12) { const g = Math.min(1, dt * 3.2 * k); o.dyaw = best[0] * g; o.dpitch = best[1] * g * .7; } } return o;
}

/** 手電筒：只在黑暗的關卡打開 */
let lamp = null; function torch(on) { if (!lamp) { lamp = new THREE.SpotLight(0xe8f4ff, 0, 42, .42, .7, .45); lamp.castShadow = false; scene.add(lamp, lamp.target); } lamp.intensity = on ? 22 : 0; if (!on) return; cam.getWorldDirection(ld); lamp.position.copy(cam.position).addScaledVector(ld, .2); lamp.position.y -= .22; lamp.target.position.copy(cam.position).addScaledVector(ld, 10); }

/* ---------- 主迴圈 ---------- */
let tour = null; const clock = new THREE.Clock(), q0 = new THREE.Quaternion(); let menuT = 0;
function frame(dt) {
  dt = Math.min(dt, .05); const run = W && (state === 'play' || state === 'end') && !paused;
  if (run) {
    const me = W.me; inp.wi = me.wi; inp.avail = [0, 1, 2].filter(i => !W.locked.includes(i)); const w = WEAPONS[me.wi], zoom = 1 + (w.ads - 1) * vm.ads, i = state === 'play' ? inp.poll(assist(dt), zoom) : { ...inp.i, mx: 0, mz: 0, fire: false };
    if (i.throw && !(W.me.nades[i.throw] > 0)) { hud.toast(i.throw === 'smoke' ? '煙霧彈用完了' : '閃光彈用完了', 1); SFX.empty(); i.throw = null; } if (inp.nade && inp.nade !== nadeWas && me.nades[inp.nade] > 0) SFX.pin(); nadeWas = inp.nade;
    W.update(dt, i); if (!W) return; const eyeY = P.eye; cam.position.set(me.pos.x, me.pos.y + (me.alive ? eyeY : Math.max(.35, eyeY - me.downT * 3)), me.pos.z); camY += (cam.position.y - camY) * Math.min(1, dt * (Math.abs(cam.position.y - camY) > 2 ? 99 : 20)); cam.position.y = camY; cam.rotation.set(inp.i.pitch, inp.i.yaw, me.alive ? dashFeel.t > 0 && S.shake ? -dashFeel.side * .085 * Math.sin(Math.min(1, dashFeel.t / .5) * Math.PI) : 0 : Math.min(.5, me.downT)); fov += (74 + (me.sprint ? 5 : 0) - fov) * Math.min(1, dt * 9); cam.fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) / zoom) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    document.body.classList.toggle('canuse', !!W.can && state === 'play'); if (W.can) $('#bUse').textContent = W.can.verb; const hz = updateMech(dt, W, cam); if (hz) { if (hz.train === 1) shake = Math.max(shake, .5 * Math.max(0, 1 - Math.abs(me.pos.x) / 22)); SFX.hazard?.(hz); if (hz.vent) SFX.gust?.(); } const dk = state === 'play' && W.darkAt(me.pos) ? 1 : 0; if (dk && !W.darkTold && W.level.darkZone) { W.darkTold = true; hud.toast('這裡沒有電：很暗，敵人也看不遠', 2.6); } if (dk || dimK) { dimK += (dk - dimK) * Math.min(1, dt * 4); if (!dk && dimK < .01) dimK = 0; R.toneMappingExposure = expo0 * (1 - (W.level.theme === 'tower' ? .46 : .22) * dimK); view.setDim?.(dimK); } torch(W.level.dark || dimK > .5, dt); $('#wet').classList.toggle('on', !!hz?.under); if (view.level.lock) view.litTo = W.step < 2 ? .24 : W.step === 2 ? .3 + .5 * (W.st?.prog || 0) : 1; view.charge = W.S?.type === 'hold' ? .3 + W.st.prog : W.step > 5 ? 1.3 : 0;
    const sc = W.scanFor?.[me.team] > 0; for (const [a, v] of views) { if ((a.team === me.team || a.civ) && v.g) v.g.visible = Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) > .7 || Math.abs(a.pos.y - me.pos.y) > 1.6; v.update(dt, sc && a.team !== me.team && Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) < 35); }
    for (let k = marks.length - 1; k >= 0; k--) { const m = marks[k]; m.t -= dt; if (m.t <= 0 || !m.a.alive || !m.a.ai.burst) { scene.remove(m.o); marks.splice(k, 1); continue; } const e = W.eye(m.a), d = aimDir(m.a.yaw, m.a.pitch), t = W.T.ray(e, d, 90); m.o.position.set(e.x, e.y - .12, e.z); m.o.lookAt(e.x + d.x * t, e.y + d.y * t, e.z + d.z * t); m.o.scale.set(1, 1, t); m.o.material.opacity = m.t < .25 ? 1 : .45; }
    for (const i of W.items) { let m = items.get(i); if (!m) { m = new THREE.Group(); if (i.type === 'med') { m.add(new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .34), new THREE.MeshStandardMaterial({ color: 0xd8dcd8, roughness: .5 }))); for (const s of [[.24, .07], [.07, .22]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(s[0], .02, s[1]), new THREE.MeshBasicMaterial({ color: 0x30e07a })); c.position.y = .16; m.add(c); } m.position.y = .15; } else { m.add(new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .03), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd27a).multiplyScalar(1.8) }))); } const g = m; m = new THREE.Group(); m.add(g); if (i.type !== 'med') g.position.y = 1; m.position.set(i.x, i.y, i.z); scene.add(m); items.set(i, m); } m.visible = i.on; if (i.type !== 'med') m.rotation.y += dt * 1.6; } for (const [i, m] of items) if (!W.items.includes(i)) { scene.remove(m); items.delete(i); }
    for (const f of [...W.walls, ...W.zones]) if (!fields.has(f)) { let m; const c = f.team === 1 ? 0x57b8ff : 0xff7a4a; if (f.r) { m = new THREE.Mesh(new THREE.CylinderGeometry(f.r, f.r, 1.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x5affa0, transparent: true, opacity: .16, side: 2, depthWrite: false, blending: 2 })); m.position.set(f.x, f.y + .6, f.z); } else { m = new THREE.Mesh(new THREE.BoxGeometry(f.x1 - f.x0, f.y1 - f.y0, f.z1 - f.z0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .26, depthWrite: false, side: 2 })); m.position.set((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, (f.z0 + f.z1) / 2); } scene.add(m); fields.set(f, m); } for (const [f, m] of fields) if (f.t <= 0) { scene.remove(m); fields.delete(f); }
    preview(W, me.alive && me.nades[inp.nade] > 0 ? inp.nade : null); updateGadgets(dt, W, cam, S); footsteps(); vm.hold = !!inp.nade; vm.update(dt, me, w, inp.last); hud.update(dt, W, cam, S); if (W.mode === 'tdm' && !me.alive) hud.toast(`${Math.max(0, Math.ceil(me.respawn - me.downT))} 秒後重生`, .5);
    if (state === 'play' && W.mode === 'story' && !me.alive && (deadT += dt) > 1.5) { state = 'dead'; inp.on = false; document.exitPointerLock?.(); $('#deadT').textContent = `會從「${W.S.title}」重新開始。`; $('#easier').classList.toggle('hide', S.diff === 'story'); show('dead'); }
  } else if (tour) { tour.frame(dt); if (view?.level.dark) torch(true); } else if (view && !W) { menuT += dt; const a = menuT * .03; const m = view.level.menu || [10, 2.3, 17, 24, 5.5, -4]; cam.position.set(m[0] + Math.sin(a) * (m[6] ?? 6), m[1] + Math.sin(a * 2) * .6, m[2] - 3 + Math.cos(a) * 3); cam.lookAt(m[3], m[4], m[5]); if (cam.fov !== 60) { cam.fov = 60; cam.updateProjectionMatrix(); } camY = cam.position.y; }
  SFX.listen(cam.position, cam.getWorldDirection(ld), INSIDE(cam.position), p => W ? !W.T.los(cam.position, { x: p.x, y: p.y + (p.y < 1 ? 1.2 : 0), z: p.z }) : false, state === 'play' && !paused);
  shake = Math.max(0, shake - dt * 3); updateFX(paused ? 0 : dt); if (view) view.cam = cam, view.update(paused ? 0 : dt, cam.position, INSIDE(cam.position));
  // 震動只在畫的時候加，畫完復原，不影響瞄準
  q0.copy(cam.quaternion); const s = shake * shake * S.shake; if (s > .001) { const t = performance.now() / 1000 * 34; cam.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 1.3) * .009 * s, Math.sin(t * .9) * .009 * s, Math.cos(t * .8) * .02 * s))); }
  R.info.reset(); R.clear(); if (S.q === 2 && comp) comp.render(dt); else R.render(scene, cam); if (W && state !== 'menu' && !(state === 'choice' && W.step < 1)) { if (!(W.me.ads && W.me.wi === 2 && vm.ads > .6)) { R.clearDepth(); R.render(vm.s, vm.c); } } cam.quaternion.copy(q0);
}
let camY = 1.6, nadeWas = null; const ld = new THREE.Vector3();

/* ---------- 選單內容 ---------- */
const seg = (el, items, get, set) => { el.innerHTML = ''; for (const [v, t] of items) { const b = document.createElement('button'); b.textContent = t; b.className = get() === v ? 'on' : ''; b.onclick = () => { set(v); save(); [...el.children].forEach(c => c.classList.toggle('on', c === b)); }; el.append(b); } };
function build() {
  const ds = Object.values(DIFFS).map(d => [d.id, d.name]), dd = () => { $('#diffD').textContent = DIFFS[S.diff].desc; }; for (const id of ['#diffs', '#diffs2']) seg($(id), ds, () => S.diff, v => { S.diff = v; dd(); }); dd();
  $('#chaps').innerHTML = ''; for (const c of CHAPTERS) {
    const ok = !!c.mission, cp = ok && c.mission[S.cps[c.id]] ? S.cps[c.id] : 0, b = document.createElement('button'), open = ok && (TEST || c.no === 1 || S.done[PLAY[PLAY.indexOf(c) - 1].id] || S.done[c.id] || cp); b.className = 'chap' + (open ? ' ok' : ''); b.disabled = !open; b.innerHTML = `<span class="no">第 ${c.no} 章${!ok ? '・製作中' : S.done[c.id] ? '・已完成' : open ? '' : '・先完成上一章'}</span><b>${c.title}</b><small>${cp ? '繼續：' + c.mission[cp].title : c.sub.split('・')[0]}</small>`; b.onclick = () => story(c, cp); $('#chaps').append(b);
    if (cp) { const n = document.createElement('button'); n.className = 'chap'; n.innerHTML = `<span class="no">第 ${c.no} 章</span><b>從頭開始</b><small>不使用上次的檢查點</small>`; n.onclick = () => { delete S.cps[c.id]; save(); story(c, 0); }; $('#chaps').append(n); }
  }
  const op = (o, pick) => { const b = document.createElement(pick ? 'button' : 'div'), bar = (n, v) => `<span>${n}</span><div class="bar"><i style="width:${v}%"></i></div>`; b.className = 'op' + (pick && S.op === o.id ? ' on' : ''); b.style.setProperty('--c', '#' + o.color.toString(16).padStart(6, '0')); b.innerHTML = `<b>${o.name}</b><em>${o.role}</em>${pick ? '' : `<p>${o.bio}</p>`}<u><strong>${o.abName}</strong>：${o.abDesc}</u><div class="st">${bar('生命', o.hp / 1.4)}${bar('護盾', o.sh / .8)}${bar('速度', (o.speed - 4.4) / 2.2 * 100)}</div>`; if (pick) b.onclick = () => { S.op = o.id; save(); $$('#pick .op').forEach(e => e.classList.toggle('on', e === b)); }; return b; };
  seg($('#maps'), ARENAS.map(a => [a.id, a.id === 'ch01' ? '舊城區' : '霓虹競技場']), () => S.map || 'ch01', v => { S.map = v; });
  $('#pick').replaceChildren(...Object.values(OPS).map(o => op(o, true))); $('#opsL').replaceChildren(...Object.values(OPS).map(o => op(o, false)));
  const L = $('#setL'); L.innerHTML = ''; const row = (t, d) => { const e = document.createElement('div'); e.className = 'set'; e.innerHTML = `<div>${t}${d ? `<small>${d}</small>` : ''}</div><div></div>`; L.append(e); return e.lastChild; }, rng = (t, k, a, b) => { const i = document.createElement('input'); i.type = 'range'; i.min = a; i.max = b; i.step = .05; i.value = S[k]; i.setAttribute('aria-label', t); i.oninput = () => { S[k] = +i.value; save(); apply(); }; row(t).append(i); }, sg = (t, d, k, it) => { const e = document.createElement('div'); e.className = 'seg'; seg(e, it, () => S[k], v => { S[k] = v; apply(); }); row(t, d).append(e); };
  if (MOBILE) { sg('自動開火', '準心對到敵人就射擊', 'auto', [[true, '開'], [false, '關']]); rng('視角靈敏度', 'tsens', .4, 2); sg('慣用手', '左手模式會把按鍵左右對調', 'lefty', [[false, '右手'], [true, '左手']]); const b = document.createElement('button'); b.id = 'keysB'; b.textContent = '自訂'; b.onclick = () => { show(null); editKeys(S, save, () => show('settings')); }; row('按鍵位置', '拖曳調整每顆按鍵的位置和大小').append(b); } else { rng('滑鼠靈敏度', 'sens', .2, 3); } sg('瞄準輔助', '準心靠近敵人時變慢並輕微跟隨', 'assist', [[0, '關'], [.6, '弱'], [1, '中'], [1.5, '強']]); sg('上下反轉', '', 'inv', [[false, '關'], [true, '開']]); sg('畫面震動', '', 'shake', [[0, '關'], [.5, '弱'], [1, '強']]); sg('閃光強度', '被閃光彈影響時的亮度', 'flash', [[1, '標準'], [.3, '柔和']]); sg('文字大小', '', 'fs', [[1, '標準'], [1.2, '大'], [1.4, '特大']]); sg('畫質', '會卡的話選低', 'q', [[0, '低'], [1, '中'], [2, '高']]); rng('音量', 'vol', 0, 1); sg('槍聲', '選了會試聽三把槍', 'gun', [[0, '厚實'], [1, '乾脆'], [2, '沉重']]); [...L.lastChild.querySelectorAll('button')].forEach(b => b.addEventListener('click', () => { audioUnlock(); setTimeout(() => SFX.gunStyle(S.gun, true), 60); }));
}
function apply() { document.documentElement.style.setProperty('--fs', S.fs); document.body.classList.toggle('lefty', !!S.lefty); SFX.volume?.(S.vol); SFX.gunStyle(S.gun); applyKeys(S.keys); resize(); }
let from = 'menu'; $$('[data-go]').forEach(b => b.onclick = () => { audioUnlock(); from = b.closest('.scr')?.id || 'menu'; build(); show(b.dataset.go); }); $('#setBack').onclick = () => show(from);
$('#goTdm').onclick = () => begin({ level: ARENAS.find(a => a.id === S.map) || ch01, mode: 'tdm', diff: S.diff, op: S.op }); $('#resume').onclick = () => pause(false); $('#retry').onclick = () => retry(); $('#quit').onclick = $('#endQ').onclick = () => toMenu(); $('#again').onclick = () => retry(); $('#easier').onclick = () => retry(true); $('#bPause').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pause(true); }); for (const n of ['selectstart', 'contextmenu', 'dragstart']) document.addEventListener(n, e => e.preventDefault());

(async () => {
  const names = ['anims', 'seven', ...GUN_FILES, ...GUN_FILES.map(n => n + '_low')], b = $('#loadB'); let n = 0; const got = await Promise.all(names.map(async k => { const g = await need([k]); b.style.width = ++n / names.length * 88 + '%'; return g; })); if (got.some(g => !g)) { $('#loadT').textContent = '模型載入失敗，請重新整理'; return; } vm = new ViewModel(got.slice(1)); initGadgets(scene, vm); hud.onSay = () => SFX.comm(); prepare(); $('#loadT').textContent = '準備霓都'; await wait(30); const tl = CHAPTERS.find(c => c.no === +Q.get('tour') && c.mission); await setLevel(tl || ch01); view.power(true); b.style.width = '100%'; apply(); R.compile(scene, cam); if (tl) { show(null); state = 'tour'; buildMech(tl, view, true); tour = makeTour({ L: tl, cam, inp, buildMech, updateMech, touch: MOBILE }); } else toMenu(); need(FOE_FILES); if (!TEST) R.setAnimationLoop(() => frame(clock.getDelta())); else R.setAnimationLoop(() => { if (!window.__stop) frame(clock.getDelta()); }); window.__ready = true;
})();
window.__NG2 = { get tour() { return tour; }, get W() { return W; }, get state() { return state; }, get view() { return view; }, get paused() { return paused; }, S, inp, cam, R, SFX, PLAY, comp: () => comp, vm: () => vm, scene, hud, views, frame, story, begin, toMenu, ch01, World, tick(n = 60) { for (let i = 0; i < n; i++) frame(1 / 60); } };
