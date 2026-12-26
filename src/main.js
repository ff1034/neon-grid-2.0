// 開機、選單、故事與對戰流程、主迴圈
import { applyKeys, editKeys } from './keys.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { World } from './sim/world.js';
import { WEAPONS, OPS, DIFFS } from './sim/data.js';
import { P, wrap, aimDir } from './sim/geo.js';
import { LevelView } from './gfx/level.js';
import { ActorView, ViewModel, need, have, warmUp, GUN_FILES, MOBILE } from './gfx/actors.js';
import { initFX, updateFX, beam, flash, spark, hitPulse } from './gfx/fx.js';
import { SFX, audioUnlock, prepare } from './gfx/audio.js';
import { initGadgets, updateGadgets, clearGadgets, preview, bang, dashStart, dashMe, dashFeel } from './gfx/gadgets.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import ch01 from './levels/ch01.js';

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), Q = new URLSearchParams(location.search), TEST = Q.has('test');
const CHAPTERS = [ch01, ...[['地下電網', '城市的電，流向地圖上沒有的樓層'], ['冠軍之夜', '霓影故意輸給你'], ['天穹要塞', '雲海上的狙擊對決'], ['熔岩之上', '生產線上全是你的臉'], ['鍛造之心', '赤弦與第六號'], ['海岸研究站', '最漂亮也最安靜的一關'], ['深海機房', '前六個人的記憶'], ['霓都封鎖', '回到最初的巷子'], ['空軌', '有人洩漏了位置'], ['晨曦之塔', '每張椅子都是一段語音'], ['主格', '它學會了你的一切']].map(([title, sub], i) => ({ no: i + 2, title, sub }))];

/* ---------- 設定與存檔 ---------- */
const S = Object.assign({ sens: 1, tsens: 1, inv: false, assist: MOBILE ? 1 : 0, auto: false, lefty: false, shake: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1, flash: matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1, fs: 1, vol: .7, gun: 0, keys: {}, q: MOBILE ? 1 : 2, diff: 'normal', op: 'seven', done: {}, shards: {}, cp: null }, (() => { try { return JSON.parse(localStorage.getItem('ng2') || '{}'); } catch (e) { return {}; } })()); S.touch = MOBILE;
if (!(S.ver >= 2)) { if (MOBILE) { S.assist = 1; S.auto = false; } S.ver = 2; try { localStorage.setItem('ng2', JSON.stringify(S)); } catch (e) { } }   // 手機預設改為：瞄準輔助開、自動開火關。舊存檔也套用一次，之後照使用者的選擇
const save = () => { try { localStorage.setItem('ng2', JSON.stringify(S)); } catch (e) { } };

/* ---------- 畫面 ---------- */
const R = new THREE.WebGLRenderer({ antialias: !MOBILE, powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); $('#view').append(R.domElement); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = !MOBILE; R.shadowMap.type = THREE.PCFSoftShadowMap; R.autoClear = false; R.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1, .05, 600); cam.rotation.order = 'YXZ'; let comp = null, bloom = null, vm = null, view = null, viewId = null; const views = new Map(), hud = new Hud(); initFX(scene);
function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, [1, MOBILE ? 1.35 : 1.25, 2][S.q])); R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (vm) { vm.c.aspect = w / h; vm.c.fov = w / h < 1 ? 75 : 56; vm.c.updateProjectionMatrix(); } if (S.q === 2 && !comp) { comp = new EffectComposer(R); comp.addPass(new RenderPass(scene, cam)); comp.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(w, h), .32, .55, .92)); comp.addPass(new OutputPass()); } if (comp) { comp.setPixelRatio(R.getPixelRatio()); comp.setSize(w, h); } }
addEventListener('resize', resize);
const inp = new Input(R.domElement, S);

/* ---------- 流程 ---------- */
let W = null, state = 'load', paused = false, shake = 0, fov = 74, deadT = 0, step = 0, dwell = 0, last = null; const marks = [];
const show = id => { $$('.scr').forEach(e => e.classList.toggle('hide', e.id !== id)); };
const wait = ms => new Promise(r => setTimeout(r, ms));
function clear() { for (const v of views.values()) v.dispose(); views.clear(); for (const m of marks) scene.remove(m.o); marks.length = 0; for (const m of items.values()) scene.remove(m); items.clear(); for (const m of fields.values()) scene.remove(m); fields.clear(); clearGadgets(); steps.clear(); hud.reset(); }
async function setLevel(L) { if (viewId === L.id) return; if (view) scene.remove(view.g); view = new LevelView(L, R, MOBILE); viewId = L.id; view.attach(scene, R); vm.s.environment = view.env; vm.s.environmentIntensity = .9; }
/** 這一場會出現的角色：先載入，並預先編譯，出場時才不會頓一下 */
const FOE_FILES = ['trooper', 'rusher', 'marksman', 'raincut'], warm = new Set();
async function cast(o) {
  const names = o.mode === 'story' ? [o.op || 'seven', ...FOE_FILES] : Object.keys(OPS); if (!await need(names)) return false;
  const fresh = names.filter(n => !warm.has(n)); if (!warm.size) { await wait(0); warmUp(R, scene, cam, names[0]); } for (const n of fresh) { warm.add(n); have(n).scene.traverse(m => { if (m.isMesh) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m.material[k]) R.initTexture(m.material[k]); }); } return true;
}
async function begin(o) {
  audioUnlock(); last = o; $('#fade').classList.add('on'); await wait(MOBILE || TEST ? 60 : 450); clear(); await setLevel(o.level); W = null; const pend = []; if (!await cast(o)) { $('#fade').classList.remove('on'); toMenu(); $('#loadT').textContent = ''; return alert('角色模型載入失敗，請檢查網路後再試一次'); } vm.setOp(OPS[o.op] || OPS.seven);
  const w = new World({ ...o, emit: (n, d) => (W ? on[n]?.(d) : pend.push([n, d])) }); w.locked = o.mode === 'story' ? [2] : []; W = w; if (o.step) { w.step = o.step - 1; for (const a of w.actors.slice()) if (a.foe) w.remove(a); pend.length = 0; pend.push(['add', w.me]); w.nextStep(); w.revive(w.me, w.cp); if (o.step > 4) w.locked = []; if (o.step > 2) view.power(true); } else view.power(o.mode !== 'story'); for (const [n, d] of pend) on[n]?.(d);
  inp.reset(w.me.yaw); inp.on = true; state = 'play'; paused = false; show(null); document.body.classList.add('playing'); $('#hud').classList.remove('hide'); if (o.mode === 'story' && !o.step) hud.toast(`第 ${o.level.no} 章　${o.level.title}`, 4); else if (o.mode === 'tdm') hud.toast('先拿 40 次擊倒', 2.5);
  if (!MOBILE && !TEST) R.domElement.requestPointerLock?.()?.catch?.(() => { }); await wait(80); $('#fade').classList.remove('on');
}
function story(from = 0) { begin({ level: ch01, mode: 'story', diff: S.diff, op: 'seven', step: from }); }
function toMenu(id = 'menu') { inp.on = false; state = 'menu'; clear(); W = null; document.body.classList.remove('playing', 'canuse'); $('#hud').classList.add('hide'); document.exitPointerLock?.(); $('#storyS').textContent = S.cp ? `繼續第 1 章：${ch01.mission[S.cp].title}` : S.done.ch01 ? '第 1 章已完成' : '第 1 章　雨巷訊號'; build(); show(id); }
function pause(v) { if (state !== 'play') return; paused = v; inp.on = !v; inp.nade = null; inp.mouse = inp.fireHeld = false; $('#retry').classList.toggle('hide', W.mode !== 'story'); if (v) { show('pause'); document.exitPointerLock?.(); } else { show(null); if (!MOBILE && !TEST) R.domElement.requestPointerLock?.()?.catch?.(() => { }); } }
function retry(easier) { if (easier) { S.diff = S.diff === 'hard' ? 'normal' : 'story'; save(); W.D = DIFFS[S.diff]; } W.retry(); inp.reset(W.me.yaw); hud.reset(); hud.objective(W.S.title); state = 'play'; paused = false; inp.on = true; show(null); if (!MOBILE && !TEST) R.domElement.requestPointerLock?.()?.catch?.(() => { }); }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && state === 'play' && !paused && !MOBILE && !TEST) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !paused) pause(true); });
addEventListener('keydown', e => { if (e.code === 'Escape' && paused && state === 'play') pause(false); });

/* ---------- 規則核心發生的事 → 畫面與聲音 ---------- */
const V = (p, y = 0) => new THREE.Vector3(p.x, p.y + y, p.z), items = new Map(), fields = new Map(), steps = new Map(), METAL = /^(metal|corr|rail|crate|paint|panel)$/, INSIDE = p => p.x > -34 && p.x < -4 && p.z > -20 && p.z < 22 && p.y < 9;
const surf = p => INSIDE(p) ? (p.y > .4 ? 'metal' : 'dry') : p.x > 59 && Math.abs(p.z) < 6 ? 'metal' : p.y > 3 || (Math.abs(p.z) > 30 && p.x > 7 && p.x < 41) ? 'dry' : 'wet';
/** 腳步聲：依走過的距離觸發，聽得出敵人從哪邊來 */
function footsteps() { for (const a of W.actors) { let s = steps.get(a); if (!s) steps.set(a, s = { x: a.pos.x, z: a.pos.z, d: 0, air: 0 }); const m = Math.hypot(a.pos.x - s.x, a.pos.z - s.z); s.x = a.pos.x; s.z = a.pos.z; if (!a.alive || m > 2) continue; if (!a.onGround) { s.air = Math.max(s.air, -a.vel.y); continue; } if (s.air > 4 && a.isMe) SFX.land(Math.min(1, s.air / 12)); s.air = 0; if (a.dash) continue; const run = Math.hypot(a.vel.x, a.vel.z) > 5; if ((s.d += m) > (run ? 2.1 : 1.65)) { s.d = 0; SFX.step(surf(a.pos), a.isMe ? null : a.pos, run); } } }
const on = {
  add(a) { if (!a.isMe) views.set(a, new ActorView(scene, a)); }, remove(a) { views.get(a)?.dispose(); views.delete(a); },
  shot({ a, w, wi, ends }) {
    const v = views.get(a), from = a.isMe ? new THREE.Vector3(.14, -.13, -.75).applyMatrix4(cam.matrixWorld) : v?.muzzle ? v.muzzle.getWorldPosition(new THREE.Vector3()) : V(a.pos, 1.4), c = a.foe ? a.foe.glow : a.isMe ? w.color : a.team === 1 ? 0x6fd0ff : 0xff8a5a;
    flash(from, c, a.isMe ? .1 : [.4, .6, .55][wi]); ends.forEach((e, i) => { const to = new THREE.Vector3(e.x, e.y, e.z); if (w.pellets < 3 || i % 2 === 0) beam(from, to, c, wi); if (e.hit) spark(to, 0xffffff, .22); else if (e.n?.hit) { spark(to, 0xffd9a0, .2); if (i % 4 === 0 && (a.isMe || Math.random() < .5)) SFX.impact(METAL.test(e.n.hit.m) ? 'metal' : 'wall', to); } });
    if (a.isMe) { vm.fire(w); shake = Math.min(1, shake + w.kick * .16); fov += w.kick * .5; inp.i.pitch = Math.min(1.45, inp.i.pitch + w.kick * (a.ads ? .0035 : .006)); SFX.fire(wi); } else { v?.once('fire', .3); SFX.fire(wi, from); }
  },
  hit({ a, t, d, head, kill, shield }) { if (!t.isMe) { hitPulse(t.pos, d > 0 ? 0xffffff : 0x7fa8ff, .14); if (d > 14 && !t.foe?.boss) views.get(t)?.once('hurt'); } if (a?.isMe && t !== a) { hud.hit(t, d, head, kill, WEAPONS[a.wi]); if (!kill) SFX.hit(d > 0 ? head ? 'head' : shield ? 'shield' : 'body' : 'none', a.wi); else SFX.kill(head); } if (t.isMe && d > 0) { hud.hurt(a, t, d); shake = Math.min(1.4, shake + .2 + d / 60); SFX.hurt(); } },
  down({ t, a }) { views.get(t)?.down(); if (W.mode === 'tdm') hud.feed(a, t); if (t.isMe) { deadT = 0; inp.mouse = inp.fireHeld = false; } },
  revive(a) { views.get(a)?.up(); if (a.isMe) inp.reset(a.yaw); }, reload(a) { SFX.reload(a.wi, WEAPONS[a.wi].reload, a.isMe ? null : a.pos); if (!a.isMe) views.get(a)?.once('reload', WEAPONS[a.wi].reload); }, switch(a) { if (a.isMe) SFX.draw(a.wi); },
  ability(a) { if (a.dash) { dashStart(a, a.isMe ? null : views.get(a), a.foe ? a.foe.glow : a.team === 1 ? 0x58c8ff : 0xff6a4a); SFX.dash(a.isMe ? null : a.pos); if (a.isMe) { dashMe(a); fov += S.shake > 0 ? 24 : 6; } } else if (a.isMe) SFX.skill(); },
  throw(n) { if (n.a.isMe) { SFX.toss(); vm.toss = .45; } else SFX.toss({ ...n.a.pos }); }, bounce({ n, v }) { SFX.bounce({ ...n.pos }, v); }, smoke(c) { SFX.smoke(c); }, flash({ pos }) { bang(pos); SFX.bang(pos); }, blind({ a, t }) { if (a.isMe) SFX.blind(t); else views.get(a)?.once('hurt'); },
  telegraph({ a, t }) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 5, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: .8, depthWrite: false })); scene.add(m); marks.push({ o: m, a, t }); SFX.charge({ ...a.pos }); },
  objective(s) { hud.objective(s.title); if (W?.mode === 'story' && W.step > 0) { S.cp = W.step; save(); SFX.ui(); } if (s.event === 'power') view.power(true); if (s.boss) hud.toast(s.boss, 2.4); }, say(l) { hud.say(l); },
  pickup({ a, i }) { if (!a.isMe) return; SFX.pickup(); if (i.type === 'med') hud.toast('生命 +40', 1); else { S.shards[ch01.id] = true; save(); hud.toast('找到資料碎片', 2); hud.say([['零七', i.text]]); } },
  over({ win, team }) { state = 'end'; inp.on = false; const s = W.stats, st = W.mode === 'story', t0 = performance.now(), fin = () => { if (state !== 'end') return; if (st && (hud.q.length || hud.sayT > 0) && performance.now() - t0 < 22000) return setTimeout(fin, 250); document.body.classList.remove('playing', 'canuse'); document.exitPointerLock?.(); $('#endT').textContent = st ? '第 1 章　完成' : team === 0 ? '平手' : win ? '勝利' : '落敗'; $('#endD').textContent = st ? '「不要相信重生。」下一章：地下電網' : `${W.teams[0]} 比 ${W.teams[1]}`; const rows = [['擊倒', s.downs], ['命中率', s.shots ? Math.round(100 * s.hits / s.shots) + '%' : '—'], ['爆頭', s.heads], ['倒下', s.deaths], ['時間', `${Math.floor(s.time / 60)} 分 ${Math.floor(s.time % 60)} 秒`]]; if (st) rows.push(['資料碎片', S.shards.ch01 ? '已找到' : '還沒找到']); $('#endS').innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); $('#endA').textContent = st ? '再玩一次' : '再來一場'; show('end'); }; setTimeout(fin, 1200); if (st) { S.done.ch01 = true; S.cp = null; save(); } },
};

/* ---------- 瞄準輔助：準心附近有敵人時變慢、輕輕跟著；手機可自動開火 ---------- */
function assist(dt) {
  const o = { slow: 1, dyaw: 0, dpitch: 0, auto: false }, me = W.me, w = WEAPONS[me.wi]; if (!me.alive) return o; const e = W.eye(me), d = aimDir(inp.i.yaw, inp.i.pitch), r = W.trace(me, e, d, w.range), foe = !!r.hit && !W.smoked(e, { x: r.hit.pos.x, y: r.hit.pos.y + 1.3, z: r.hit.pos.z }); $('#cross').classList.toggle('foe', foe);
  dwell = foe ? dwell + dt : Math.max(0, dwell - dt * 3); if (S.auto && MOBILE && foe && r.t < (w.pellets > 1 ? 13 : 75) && dwell > (me.wi === 2 ? .2 : .07)) o.auto = !(r.hit.protect > 0);
  if (!S.assist) return o; let best = null, bs = .13 * w.assist; for (const a of W.actors) { if (a.team === me.team || !a.alive) continue; const x = a.pos.x - e.x, z = a.pos.z - e.z, y = a.pos.y + 1.2 - e.y, L = Math.hypot(x, z); if (L > 60 || L < 1) continue; const dy = wrap(Math.atan2(-x, -z) - inp.i.yaw), dp = Math.atan2(y, L) - inp.i.pitch, q = Math.hypot(dy, dp * .8), lim = Math.max(.05, Math.min(.13, 1.5 / L)) * (1 + S.assist * .3); if (q < lim && q < bs && W.sees(e, { x: a.pos.x, y: a.pos.y + 1.2, z: a.pos.z }, me.team)) { bs = q; best = [dy, dp, q / lim]; } }
  if (best) { const k = S.assist * (1 - best[2] * .5); o.slow = 1 - .4 * Math.min(1, k); const act = Math.hypot(inp.look.x, inp.look.y) > 1e-4 || Math.hypot(inp.i.mx, inp.i.mz) > .1 || o.auto; if (act && best[2] > .12) { const g = Math.min(1, dt * 3.2 * k); o.dyaw = best[0] * g; o.dpitch = best[1] * g * .7; } } return o;
}

/* ---------- 主迴圈 ---------- */
const clock = new THREE.Clock(), q0 = new THREE.Quaternion(); let menuT = 0;
function frame(dt) {
  dt = Math.min(dt, .05); const run = W && (state === 'play' || state === 'end') && !paused;
  if (run) {
    const me = W.me; inp.wi = me.wi; inp.avail = [0, 1, 2].filter(i => !W.locked.includes(i)); const w = WEAPONS[me.wi], zoom = 1 + (w.ads - 1) * vm.ads, i = state === 'play' ? inp.poll(assist(dt), zoom) : { ...inp.i, mx: 0, mz: 0, fire: false };
    if (i.throw && !(W.me.nades[i.throw] > 0)) { hud.toast(i.throw === 'smoke' ? '煙霧彈用完了' : '閃光彈用完了', 1); SFX.empty(); i.throw = null; } if (inp.nade && inp.nade !== nadeWas && me.nades[inp.nade] > 0) SFX.pin(); nadeWas = inp.nade;
    W.update(dt, i); if (!W) return; const eyeY = P.eye; cam.position.set(me.pos.x, me.pos.y + (me.alive ? eyeY : Math.max(.35, eyeY - me.downT * 3)), me.pos.z); camY += (cam.position.y - camY) * Math.min(1, dt * (Math.abs(cam.position.y - camY) > 2 ? 99 : 20)); cam.position.y = camY; cam.rotation.set(inp.i.pitch, inp.i.yaw, me.alive ? dashFeel.t > 0 && S.shake ? -dashFeel.side * .085 * Math.sin(Math.min(1, dashFeel.t / .5) * Math.PI) : 0 : Math.min(.5, me.downT)); fov += (74 + (me.sprint ? 5 : 0) - fov) * Math.min(1, dt * 9); cam.fov = 2 * Math.atan(Math.tan(fov * Math.PI / 360) / zoom) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    document.body.classList.toggle('canuse', W.S?.type === 'use' && W.st?.near && state === 'play'); if (W.S?.type === 'use') $('#bUse').textContent = W.S.verb; view.charge = W.S?.type === 'hold' ? .3 + W.st.prog : W.step > 5 ? 1.3 : 0;
    const sc = W.scanFor?.[me.team] > 0; for (const [a, v] of views) v.update(dt, sc && a.team !== me.team && Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) < 35);
    for (let k = marks.length - 1; k >= 0; k--) { const m = marks[k]; m.t -= dt; if (m.t <= 0 || !m.a.alive || !m.a.ai.burst) { scene.remove(m.o); marks.splice(k, 1); continue; } const e = W.eye(m.a), d = aimDir(m.a.yaw, m.a.pitch), t = W.T.ray(e, d, 90); m.o.position.set(e.x, e.y - .12, e.z); m.o.lookAt(e.x + d.x * t, e.y + d.y * t, e.z + d.z * t); m.o.scale.set(1, 1, t); m.o.material.opacity = m.t < .25 ? 1 : .45; }
    for (const i of W.items) { let m = items.get(i); if (!m) { m = new THREE.Group(); if (i.type === 'med') { m.add(new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .34), new THREE.MeshStandardMaterial({ color: 0xd8dcd8, roughness: .5 }))); for (const s of [[.24, .07], [.07, .22]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(s[0], .02, s[1]), new THREE.MeshBasicMaterial({ color: 0x30e07a })); c.position.y = .16; m.add(c); } m.position.y = .15; } else { m.add(new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .03), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd27a).multiplyScalar(1.8) }))); } const g = m; m = new THREE.Group(); m.add(g); if (i.type !== 'med') g.position.y = 1; m.position.set(i.x, i.y, i.z); scene.add(m); items.set(i, m); } m.visible = i.on; if (i.type !== 'med') m.rotation.y += dt * 1.6; } for (const [i, m] of items) if (!W.items.includes(i)) { scene.remove(m); items.delete(i); }
    for (const f of [...W.walls, ...W.zones]) if (!fields.has(f)) { let m; const c = f.team === 1 ? 0x57b8ff : 0xff7a4a; if (f.r) { m = new THREE.Mesh(new THREE.CylinderGeometry(f.r, f.r, 1.2, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x5affa0, transparent: true, opacity: .16, side: 2, depthWrite: false, blending: 2 })); m.position.set(f.x, f.y + .6, f.z); } else { m = new THREE.Mesh(new THREE.BoxGeometry(f.x1 - f.x0, f.y1 - f.y0, f.z1 - f.z0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .26, depthWrite: false, side: 2 })); m.position.set((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, (f.z0 + f.z1) / 2); } scene.add(m); fields.set(f, m); } for (const [f, m] of fields) if (f.t <= 0) { scene.remove(m); fields.delete(f); }
    preview(W, me.alive && me.nades[inp.nade] > 0 ? inp.nade : null); updateGadgets(dt, W, cam, S); footsteps(); vm.hold = !!inp.nade; vm.update(dt, me, w, inp.last); hud.update(dt, W, cam, S); if (W.mode === 'tdm' && !me.alive) hud.toast(`${Math.max(0, Math.ceil(me.respawn - me.downT))} 秒後重生`, .5);
    if (state === 'play' && W.mode === 'story' && !me.alive && (deadT += dt) > 1.5) { state = 'dead'; inp.on = false; document.exitPointerLock?.(); $('#deadT').textContent = `會從「${W.S.title}」重新開始。`; $('#easier').classList.toggle('hide', S.diff === 'story'); show('dead'); }
  } else if (view && !W) { menuT += dt; const a = menuT * .03; cam.position.set(10 + Math.sin(a) * 6, 2.3 + Math.sin(a * 2) * .6, 14 + Math.cos(a) * 3); cam.lookAt(24, 5.5, -4); if (cam.fov !== 60) { cam.fov = 60; cam.updateProjectionMatrix(); } camY = cam.position.y; }
  SFX.listen(cam.position, cam.getWorldDirection(ld), INSIDE(cam.position), p => W ? !W.T.los(cam.position, { x: p.x, y: p.y + (p.y < 1 ? 1.2 : 0), z: p.z }) : false, state === 'play' && !paused);
  shake = Math.max(0, shake - dt * 3); updateFX(paused ? 0 : dt); if (view) view.update(paused ? 0 : dt, cam.position, cam.position.x > -34 && cam.position.x < -4 && cam.position.z > -20 && cam.position.z < 22 && cam.position.y < 9);
  // 震動只在畫的時候加，畫完復原，不影響瞄準
  q0.copy(cam.quaternion); const s = shake * shake * S.shake; if (s > .001) { const t = performance.now() / 1000 * 34; cam.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 1.3) * .009 * s, Math.sin(t * .9) * .009 * s, Math.cos(t * .8) * .02 * s))); }
  R.info.reset(); R.clear(); if (S.q === 2 && comp) comp.render(dt); else R.render(scene, cam); if (W && state !== 'menu') { if (!(W.me.ads && W.me.wi === 2 && vm.ads > .6)) { R.clearDepth(); R.render(vm.s, vm.c); } } cam.quaternion.copy(q0);
}
let camY = 1.6, nadeWas = null; const ld = new THREE.Vector3();

/* ---------- 選單內容 ---------- */
const seg = (el, items, get, set) => { el.innerHTML = ''; for (const [v, t] of items) { const b = document.createElement('button'); b.textContent = t; b.className = get() === v ? 'on' : ''; b.onclick = () => { set(v); save(); [...el.children].forEach(c => c.classList.toggle('on', c === b)); }; el.append(b); } };
function build() {
  const ds = Object.values(DIFFS).map(d => [d.id, d.name]), dd = () => { $('#diffD').textContent = DIFFS[S.diff].desc; }; for (const id of ['#diffs', '#diffs2']) seg($(id), ds, () => S.diff, v => { S.diff = v; dd(); }); dd();
  $('#chaps').innerHTML = ''; for (const c of CHAPTERS) { const b = document.createElement('button'), ok = !!c.mission; b.className = 'chap' + (ok ? ' ok' : ''); b.disabled = !ok; b.innerHTML = `<span class="no">第 ${c.no} 章${ok ? S.done[c.id] ? '・已完成' : '' : '・製作中'}</span><b>${c.title}</b><small>${ok && S.cp ? '繼續：' + c.mission[S.cp].title : c.sub.split('・')[0]}</small>`; if (ok) b.onclick = () => story(S.cp || 0); $('#chaps').append(b); if (ok && S.cp) { const n = document.createElement('button'); n.className = 'chap'; n.innerHTML = '<span class="no">第 1 章</span><b>從頭開始</b><small>不使用上次的檢查點</small>'; n.onclick = () => { S.cp = null; save(); story(0); }; $('#chaps').append(n); } }
  const op = (o, pick) => { const b = document.createElement(pick ? 'button' : 'div'), bar = (n, v) => `<span>${n}</span><div class="bar"><i style="width:${v}%"></i></div>`; b.className = 'op' + (pick && S.op === o.id ? ' on' : ''); b.style.setProperty('--c', '#' + o.color.toString(16).padStart(6, '0')); b.innerHTML = `<b>${o.name}</b><em>${o.role}</em>${pick ? '' : `<p>${o.bio}</p>`}<u><strong>${o.abName}</strong>：${o.abDesc}</u><div class="st">${bar('生命', o.hp / 1.4)}${bar('護盾', o.sh / .8)}${bar('速度', (o.speed - 4.4) / 2.2 * 100)}</div>`; if (pick) b.onclick = () => { S.op = o.id; save(); $$('#pick .op').forEach(e => e.classList.toggle('on', e === b)); }; return b; };
  $('#pick').replaceChildren(...Object.values(OPS).map(o => op(o, true))); $('#opsL').replaceChildren(...Object.values(OPS).map(o => op(o, false)));
  const L = $('#setL'); L.innerHTML = ''; const row = (t, d) => { const e = document.createElement('div'); e.className = 'set'; e.innerHTML = `<div>${t}${d ? `<small>${d}</small>` : ''}</div><div></div>`; L.append(e); return e.lastChild; }, rng = (t, k, a, b) => { const i = document.createElement('input'); i.type = 'range'; i.min = a; i.max = b; i.step = .05; i.value = S[k]; i.setAttribute('aria-label', t); i.oninput = () => { S[k] = +i.value; save(); apply(); }; row(t).append(i); }, sg = (t, d, k, it) => { const e = document.createElement('div'); e.className = 'seg'; seg(e, it, () => S[k], v => { S[k] = v; apply(); }); row(t, d).append(e); };
  if (MOBILE) { sg('自動開火', '準心對到敵人就射擊', 'auto', [[true, '開'], [false, '關']]); rng('視角靈敏度', 'tsens', .4, 2); sg('慣用手', '左手模式會把按鍵左右對調', 'lefty', [[false, '右手'], [true, '左手']]); const b = document.createElement('button'); b.id = 'keysB'; b.textContent = '自訂'; b.onclick = () => { show(null); editKeys(S, save, () => show('settings')); }; row('按鍵位置', '拖曳調整每顆按鍵的位置和大小').append(b); } else { rng('滑鼠靈敏度', 'sens', .2, 3); } sg('瞄準輔助', '準心靠近敵人時變慢並輕微跟隨', 'assist', [[0, '關'], [.6, '弱'], [1, '中'], [1.5, '強']]); sg('上下反轉', '', 'inv', [[false, '關'], [true, '開']]); sg('畫面震動', '', 'shake', [[0, '關'], [.5, '弱'], [1, '強']]); sg('閃光強度', '被閃光彈影響時的亮度', 'flash', [[1, '標準'], [.3, '柔和']]); sg('文字大小', '', 'fs', [[1, '標準'], [1.2, '大'], [1.4, '特大']]); sg('畫質', '會卡的話選低', 'q', [[0, '低'], [1, '中'], [2, '高']]); rng('音量', 'vol', 0, 1); sg('槍聲', '選了會試聽三把槍', 'gun', [[0, '厚實'], [1, '乾脆'], [2, '沉重']]); [...L.lastChild.querySelectorAll('button')].forEach(b => b.addEventListener('click', () => { audioUnlock(); setTimeout(() => SFX.gunStyle(S.gun, true), 60); }));
}
function apply() { document.documentElement.style.setProperty('--fs', S.fs); document.body.classList.toggle('lefty', !!S.lefty); SFX.volume?.(S.vol); SFX.gunStyle(S.gun); applyKeys(S.keys); resize(); }
let from = 'menu'; $$('[data-go]').forEach(b => b.onclick = () => { audioUnlock(); from = b.closest('.scr')?.id || 'menu'; build(); show(b.dataset.go); }); $('#setBack').onclick = () => show(from);
$('#goTdm').onclick = () => begin({ level: ch01, mode: 'tdm', diff: S.diff, op: S.op }); $('#resume').onclick = () => pause(false); $('#retry').onclick = () => retry(); $('#quit').onclick = $('#endQ').onclick = () => toMenu(); $('#again').onclick = () => retry(); $('#easier').onclick = () => retry(true); $('#endA').onclick = () => begin({ ...last, step: 0 }); $('#bPause').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pause(true); }); for (const n of ['selectstart', 'contextmenu', 'dragstart']) document.addEventListener(n, e => e.preventDefault());

(async () => {
  const names = ['anims', 'seven', ...GUN_FILES, ...GUN_FILES.map(n => n + '_low')], b = $('#loadB'); let n = 0; const got = await Promise.all(names.map(async k => { const g = await need([k]); b.style.width = ++n / names.length * 88 + '%'; return g; })); if (got.some(g => !g)) { $('#loadT').textContent = '模型載入失敗，請重新整理'; return; } vm = new ViewModel(got.slice(1)); initGadgets(scene, vm); hud.onSay = () => SFX.comm(); prepare(); $('#loadT').textContent = '準備霓都'; await wait(30); await setLevel(ch01); view.power(true); b.style.width = '100%'; apply(); R.compile(scene, cam); toMenu(); need(FOE_FILES); if (!TEST) R.setAnimationLoop(() => frame(clock.getDelta())); else R.setAnimationLoop(() => { if (!window.__stop) frame(clock.getDelta()); }); window.__ready = true;
})();
window.__NG2 = { get W() { return W; }, get state() { return state; }, get view() { return view; }, get paused() { return paused; }, S, inp, cam, R, SFX, vm: () => vm, scene, hud, views, frame, story, begin, toMenu, ch01, World, tick(n = 60) { for (let i = 0; i < n; i++) frame(1 / 60); } };
