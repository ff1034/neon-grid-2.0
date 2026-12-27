// 把關卡資料變成畫面：方塊長出窗戶、窗台、管線、招牌；加上燈光、雨、反射環境
import * as THREE from 'three';
import { makeMaterials, signTex, radial } from './textures.js';
import { Kit } from './kit.js';
import * as PR from './props.js';
import * as TH from './themes.js';
import { LOOKS2 } from './themes2.js';
import { AIR } from './grid.js';
import { GRID_PROPS } from './gridprops.js';
import { ARENA_AIR } from './arena.js';
import { ARENA_PROPS } from './arenaprops.js';
import { artAtlas } from './arenafx.js';
import { ctlAtlas } from './arenactl.js';
import { skyAtlas } from './skyfx.js';
import { SKY_AIR, SKY_LOOK } from './sky.js';
import { SKY_PROPS } from './skyprops.js';
import { magmaAtlas } from './magmafx.js';
import { partsAtlas } from './bodyparts.js';
import { MAGMA_AIR, MAGMA_LOOK } from './magma.js';
import { MAGMA_PROPS } from './magmaprops.js';
import { gearAtlas } from './magmagear.js';
import { forgeAtlas } from './forgefx.js';
import { FORGE_AIR, FORGE_LOOK } from './forge.js';
import { FORGE_PROPS } from './forgeprops.js';
import { coastAtlas } from './coastfx.js';
import { coast7Atlas } from './coastatlas.js';
import { COAST_AIR, COAST_LOOK } from './coast.js';
import { COAST_PROPS } from './coastprops.js';
import { prepass } from './coastplus.js';
import { deepAtlas } from './deepfx.js';
import { DEEP_AIR, DEEP_LOOK } from './deep.js';
import { DEEP_PROPS } from './deepprops.js';
import { LOCK_PROPS } from './lockprops.js';
import { lockAtlas } from './lockfx.js';
import { commonMats } from './common.js';
import { LOCK_LOOK, lockMats, dressLock, postLock } from './lock.js';
import { rainAtlas } from './rainfx.js';
import { RAIN_PROPS } from './rainprops.js';
import { dressRain, postRain } from './rain.js';
import { STREET_GEAR, streetAtlas, plazaGround } from './streetgear.js';
import { airAtlas, flapMat } from './airfx.js';
import { AIR_PROPS } from './airprops.js';
import { RAIL_LOOK, RAIL_AIR, postRail } from './airrail.js';
import { towerAtlas } from './towerfx.js';
import { TOWER_LOOK, TOWER_AIR, postTower } from './tower.js';
import { TOWER_PROPS } from './towermore.js';
import { nullaAtlas } from './nullafx.js';
import { NULLA_LOOK, NULLA_AIR, NULLA_PROPS, postNulla } from './nulla.js';
import { rampH } from '../sim/geo.js';
import './gridgear.js';
import { grid2Atlas } from './gridatlas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** 收集同材質的面，最後合成一個網格 */
class Batch {
  constructor(mat, tile) { this.m = mat; this.t = tile; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, n, col, uv, ao = [1, 1, 1, 1]) { const k = this.p.length / 3; [a, b, c, d].forEach((v, j) => { this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(col.r * ao[j], col.g * ao[j], col.b * ao[j]); }); this.u.push(...uv); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); const m = new THREE.Mesh(g, this.m); m.castShadow = m.receiveShadow = true; return m; }
}
const WHITE = new THREE.Color(1, 1, 1);
function addBox(B, b, col = WHITE) {
  const { x0, x1, y0, y1, z0, z1 } = b, t = B.t, H = y1 - y0, side = (ax, at, a0, a1, s) => {
    // 側面切成下、上兩段：貼地那段漸暗，模擬接觸陰影
    const cuts = y0 < .1 && H > 1.6 ? [y0, y0 + 1.1, y1] : [y0, y1], n = ax === 'x' ? V(s, 0, 0) : V(0, 0, s);
    for (let k = 0; k < cuts.length - 1; k++) { const lo = cuts[k], hi = cuts[k + 1], P = (q, y) => ax === 'x' ? V(at, y, q) : V(q, y, at); let l = a0, r = a1; if ((ax === 'z' && s < 0) || (ax === 'x' && s > 0)) [l, r] = [a1, a0]; const U = q => t ? q / t : (q - a0) / (a1 - a0), Y = y => t ? y / t : (y - y0) / H, d = k === 0 && y0 < .1 ? .5 : 1; B.quad(P(l, lo), P(r, lo), P(r, hi), P(l, hi), n, col, [U(l), Y(lo), U(r), Y(lo), U(r), Y(hi), U(l), Y(hi)], [d, d, 1, 1]); }
  };
  side('z', z1, x0, x1, 1); side('z', z0, x0, x1, -1); side('x', x1, z0, z1, 1); side('x', x0, z0, z1, -1);
  const T = (x, z) => t ? [x / t, z / t] : [(x - x0) / (x1 - x0), (z - z0) / (z1 - z0)];
  B.quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), V(0, 1, 0), col, [...T(x0, z1), ...T(x1, z1), ...T(x1, z0), ...T(x0, z0)]);
  if (y0 > .3) B.quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), V(0, -1, 0), col, [...T(x0, z0), ...T(x1, z0), ...T(x1, z1), ...T(x0, z1)], [.7, .7, .7, .7]);
}

let matCache = null; const OVER = { grid: GRID_PROPS, arena: ARENA_PROPS, sky: SKY_PROPS, magma: MAGMA_PROPS, forge: FORGE_PROPS, coast: COAST_PROPS, deep: DEEP_PROPS, rail: AIR_PROPS, tower: TOWER_PROPS, nulla: NULLA_PROPS }, AIRS = { grid: AIR, arena: ARENA_AIR, sky: SKY_AIR, magma: MAGMA_AIR, forge: FORGE_AIR, coast: COAST_AIR, deep: DEEP_AIR, rail: RAIL_AIR, tower: TOWER_AIR, nulla: NULLA_AIR };
export const LOOKS = {
  ...LOOKS2, sky: SKY_LOOK, magma: MAGMA_LOOK, forge: FORGE_LOOK, coast: COAST_LOOK, deep: DEEP_LOOK, rail: RAIL_LOOK, tower: TOWER_LOOK, nulla: NULLA_LOOK,
  dawn: LOCK_LOOK,
  undergrid: { closed: true, fog: 0x15202b, dens: .011, sky: [0x05080c, 0x0b1118, 0x0b1118], hemi: [0x9fb4d0, 0x4c4034, 2.3], sun: [0xffe6c8, 1.5], sunDir: [9, 50, 6], exposure: 1.2 },
  rainnight: { fog: 0x222d3d, dens: .0095, sky: [0x0c1320, 0x27364e, 0x453f49], hemi: [0x93aedb, 0x4a4038, 2.7], sun: [0xb4ccff, 2.3], sunDir: [-30, 48, 22], rain: 1, exposure: 1.2 } };

export class LevelView {
  constructor(level, renderer, mobile) {
    this.level = level; this.mobile = mobile; this.g = new THREE.Group(); this.L = LOOKS[level.look]; this.t = 0; const th = level.theme; this.anim = []; this.tmr = { value: 0 }; this.fl = [];
    const M = this.mats = matCache ||= makeMaterials(mobile, mobile ? 2 : Math.min(8, renderer.capabilities.getMaxAnisotropy())), batches = {}, bat = n => batches[n] ||= (m => new Batch(m.mat, m.tile))(M[n] || (n === 'ceil' && /coast|tower|nulla/.test(th || '') ? M.white : M.concrete));
    const [bx0, bz0, bx1, bz1] = level.bounds, col = new THREE.Color();
    // 地面：街道柏油、騎樓與廣場石板
    if (th === 'grid') { commonMats(M, mobile); gearAtlas(M); streetAtlas(M); grid2Atlas(M, mobile); } if (th === 'arena' || th === 'sky') { artAtlas(M, mobile); ctlAtlas(M, mobile); } if (th === 'arena' || th === 'sky') commonMats(M, mobile); if (th === 'arena' || th === 'magma') streetAtlas(M); if (th === 'sky') skyAtlas(M, mobile); if (th === 'magma' || th === 'forge') { magmaAtlas(M, mobile); partsAtlas(M, mobile); } if (th === 'magma') { commonMats(M, mobile); forgeAtlas(M, mobile); gearAtlas(M); } if (th === 'forge') { forgeAtlas(M, mobile); commonMats(M, mobile); gearAtlas(M); streetAtlas(M); towerAtlas(M, mobile); } if (th === 'coast') { coastAtlas(M, mobile); coast7Atlas(M, mobile); commonMats(M, mobile); gearAtlas(M); towerAtlas(M, mobile); } if (th === 'deep') deepAtlas(M, mobile); if (th === 'rail') { airAtlas(M, mobile); flapMat(M); } if (th === 'tower') towerAtlas(M, mobile); if (th === 'nulla') { for (const f of [lockMats, grid2Atlas, rainAtlas, artAtlas, ctlAtlas, skyAtlas, magmaAtlas, gearAtlas, streetAtlas, partsAtlas, forgeAtlas, coastAtlas, coast7Atlas, deepAtlas, airAtlas, towerAtlas, nullaAtlas]) f(M, mobile); flapMat(M); } if (!th) { level.lock ? lockMats(M, mobile) : level.rain ? rainAtlas(M, mobile) : lockAtlas(M, mobile); if (level.lock || level.rain) { commonMats(M, mobile); gearAtlas(M); streetAtlas(M); } } if (level.floors) for (const [a, b, c, d, m, q] of level.floors) addBox(bat(m), { x0: a, x1: c, z0: b, z1: d, y0: -.5, y1: 0 }, new THREE.Color(q ?? 0xffffff)); else if (th) { if ((level.base ?? 0) === 0) addBox(bat(level.floorMat || 'floor'), { x0: bx0, x1: bx1, z0: bz0, z1: bz1, y0: -.5, y1: 0 }); } else addBox(bat('asphalt'), { x0: bx0, x1: bx1, z0: bz0, z1: bz1, y0: -.5, y1: 0 }); for (const [a, b, c, d] of th ? level.paved || [] : [[2, -38, 46, 40]]) bat('paving').quad(V(a, .012, d), V(c, .012, d), V(c, .012, b), V(a, .012, b), V(0, 1, 0), WHITE, [a / 4, d / 4, c / 4, d / 4, c / 4, b / 4, a / 4, b / 4]);
    const K = this.K = new Kit(M, !mobile, level.zones); const CLEAN = /arena|sky|coast|tower|nulla|rail/.test(th || ''); if (CLEAN) this.K.alias = th === 'arena' ? { coat: 'paint', metal: 'stage' } : { coat: 'paint', metal: 'sdeck' }; if (th === 'coast') Object.assign(this.K.alias, { wood: 'oak', concrete: 'cast' }); if (th === 'rail' || th === 'tower') Object.assign(this.K.alias, { plain: 'gel', cloth: 'weave', steel: 'brush' }); if (level.lock) K.alias = { room: 'roomL', lit: 'litD' }; if (level.rain) K.alias = { klit: 'rlit', kdec: 'rdec', nlitL: 'nlitR' }; const LO = level.lock ? { ...LOCK_PROPS, ...STREET_GEAR } : level.rain ? { ...RAIN_PROPS, ...STREET_GEAR } : th ? null : { car: LOCK_PROPS.car, barrier: LOCK_PROPS.barrier }; this.shop = []; this.pools = [];
    for (const b of level.boxes) {
      const PP = OVER[th]?.[b.f || (b.screen ? 'screenWall' : b.trim ? 'barrier' : b.m === 'corr' ? 'container' : b.m === 'crate' ? 'crate' : '')]; if (PP) { PP(K, b, this); continue; } if (b.f && LO?.[b.f]) { LO[b.f](K, b, this); continue; } if (b.f) { TH.PROPS[b.f](K, b, this); continue; } if (b.screen) { TH.PROPS.screenWall(K, b, this); continue; } if (b.hidden) continue;
      const f = b.car ? 'car' : b.stall ? 'stall' : b.dumpster ? 'dumpster' : b.planter ? 'planter' : b.pillar || b.pylon ? 'pillar' : b.panel ? 'cabinet' : b.m === 'corr' ? 'container' : b.m === 'crate' ? 'crate' : b.trim ? 'barrier' : null; if (f) { (LO?.[f] || PR[f])(K, b, this); continue; }
      if (b.m === 'rail') { this.rail(bat('rail'), b); continue; }
      const name = th === 'arena' && b.m === 'metal' ? 'stage' : b.roof && b.m === 'metal' ? 'corr' : M[b.m] ? b.m : 'concrete'; col.set(b.roof && b.m === 'metal' ? 0x6d747a : 0xffffff); if (b.seed) col.set([0xffffff, 0xe6dccf, 0xd3dade, 0xddd6c8, 0xc2cbd0][b.seed % 5]); if (b.col) col.set(b.col); if (b.lum) col.multiplyScalar(b.lum); addBox(bat(b.ceil ? b.cm || 'ceil' : name), b, col); if (b.wall) TH.wall(K, b, this); if (b.ceil) TH.ceil(K, b, this);
      if (b.bld && !b.plain) PR.facade(K, b, this); if (b.deck) PR.deck(K, b); if (b.tower) { PR.tower(K, b); this.tower(b); } if (b.plinth) PR.plinth(K, b);
    }
    for (const r of level.ramps) { PR.ramp(K, r); if (r.m === 'metal') continue; const B = bat(M[r.m] ? r.m : 'concrete'), t = B.t, c = [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]].map(([x, z]) => V(x, rampH(r, x, z), z)), up = V(0, 0, 0).crossVectors(c[3].clone().sub(c[0]), c[1].clone().sub(c[0])).normalize(); B.quad(c[0], c[3], c[2], c[1], up, WHITE, [c[0], c[3], c[2], c[1]].flatMap(p => [p.x / t, p.z / t])); for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4], a0 = V(a.x, r.y0, a.z), b0 = V(b.x, r.y0, b.z); if (a.y - r.y0 < .01 && b.y - r.y0 < .01) continue; const n = V(0, 0, 0).crossVectors(V(0, 1, 0), b.clone().sub(a).setY(0)).normalize(), h = q => Math.hypot(q.x, q.z) / t; B.quad(b0, a0, a, b, n.negate(), WHITE, [h(b0), 0, h(a0), 0, h(a), a.y / t, h(b), b.y / t], [.55, .55, 1, 1]); } }
    for (const k in batches) { const m = batches[k].mesh(); m.name = k; if (/asphalt|paving|floor|ceil|tile|sand|terrazzo|epoxy|stage|sdeck|plate|gravel|rib/.test(k)) m.castShadow = false; this.g.add(m); }
    for (const b of level.boxes) if (b.panel) this.cabinet(b); if (th) TH.DRESS[th](K, this); else { PR.warehouse(K, this); PR.outside(K, this); PR.street(K, this); if (level.lock) dressLock(K, this); if (level.rain) dressRain(K, this); if (level.lock || level.rain) plazaGround(K, this); } this.signs(); this.lamps(renderer); this.lights(); if (this.L.rain) this.rain(); if (!th) { this.steam(); (level.rain ? postRain : postLock)(this, K); } if (th === 'rail') postRail(this, K); if (th === 'tower') postTower(this, K); if (th === 'nulla') postNulla(this, K); if (!this.L.closed && !this.L.noCity) this.traffic(); this.tris = K.build(this.g); if (th === 'coast' || th === 'deep') prepass(this); this.environment(renderer);
  }
  /** 欄杆：立柱加三道橫桿，看得穿 */
  rail(B, b) {
    const ax = b.x1 - b.x0 > b.z1 - b.z0, a0 = ax ? b.x0 : b.z0, a1 = ax ? b.x1 : b.z1, c = ax ? (b.z0 + b.z1) / 2 : (b.x0 + b.x1) / 2, bar = (p, q, y0, y1, w) => addBox(B, ax ? { x0: p, x1: q, z0: c - w, z1: c + w, y0, y1 } : { z0: p, z1: q, x0: c - w, x1: c + w, y0, y1 });
    for (const [h, w] of [[1, .03], [.66, .016], [.34, .016]]) bar(a0, a1, b.y0 + h - w, b.y0 + h + w, w); const n = Math.max(1, Math.round((a1 - a0) / 1.6)); for (let i = 0; i <= n; i++) { const p = Math.min(a1 - .05, a0 + (a1 - a0) * i / n); bar(p, p + .05, b.y0, b.y0 + 1, .025); }
  }
  open(x, z, y = 3) { const [a, b, c, d] = this.level.bounds; if (x < a || x > c || z < b || z > d) return false; for (const q of this.level.boxes) if (q.bld && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && q.y1 > y) return false; return true; }
  cabinet(b) { const m = this.led = new THREE.Mesh(new THREE.BoxGeometry(.04, .1, 1.1), new THREE.MeshBasicMaterial({ color: 0xff3020 })); m.position.set(b.x0 - .03, 1.86, (b.z0 + b.z1) / 2); this.g.add(m); }
  power(on) { this.on = on; if (this.led) this.led.material.color.set(on ? 0x30ff80 : 0xff3020); }
  tower(b) {
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, dark = new THREE.MeshStandardMaterial({ color: 0x2b3036, metalness: .7, roughness: .4 }), glow = this.core = new THREE.MeshBasicMaterial({ color: 0x49c8ff });
    for (const y of [4.6, 9.5, 14.5, 19.5]) { const r = new THREE.Mesh(new THREE.TorusGeometry(3.1, .16, 8, 32), dark); r.rotation.x = Math.PI / 2; r.position.set(cx, y, cz); r.castShadow = true; this.g.add(r); const l = new THREE.Mesh(new THREE.TorusGeometry(3.12, .045, 6, 40), glow); l.rotation.x = Math.PI / 2; l.position.set(cx, y - .2, cz); this.g.add(l); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.3, .14, .14), dark); const a = k * Math.PI / 2; s.position.set(cx + Math.cos(a) * 2.5, y, cz + Math.sin(a) * 2.5); s.rotation.y = -a; this.g.add(s); } }
    const an = new THREE.Mesh(new THREE.CylinderGeometry(.05, .16, 9, 8), dark); an.position.set(cx, b.y1 + 4.5, cz); this.g.add(an); const tip = this.tip = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 })); tip.position.set(cx, b.y1 + 9, cz); this.g.add(tip);
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshBasicMaterial({ map: signTex('RELAY 07', 'SIGNAL', '#49c8ff', 1.5, 1) })); p.position.set(cx - s * 2.02, 2.9, cz); p.rotation.y = -s * Math.PI / 2; this.g.add(p); }
  }
  signs() { for (const s of this.level.signs) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ map: signTex(s.t, s.s, s.c, s.w, s.h), color: new THREE.Color().setScalar(s.k || 1.1) })); m.position.set(s.x, s.y, s.z); m.rotation.y = s.yaw; m.translateZ(.14); const b = new THREE.Mesh(new THREE.BoxGeometry(s.w + .1, s.h + .1, .14), new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: .5, metalness: .5 })); b.position.copy(m.position); b.rotation.y = s.yaw; b.translateZ(-.08); this.g.add(m, b); if (/拉麵|當舖/.test(s.t)) this.fl.push(m.material); } }
  lamps() {
    this.src = []; const tex = radial(), halo = [];
    for (const [x, z, c] of this.level.lamps || []) { const wall = !this.open(x, z + (z > 0 ? .8 : -.8)), h = 5, dir = z > 0 ? -1 : 1; PR.lamp(this.K, x, z, dir, wall, c); this.src.push({ x, y: h - .4, z: z + dir * 1.4, c, k: 85 }); halo.push([x, h - .1, z + dir * 1.4, c, 2.4]); this.pool(tex, x, z + dir * 1.6, c, 7.5); }
    for (const [x, y, z, c] of this.level.indoor || []) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.8, .07, .16), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.9) })); t.position.set(x, y, z); this.g.add(t); (this.tubes ||= []).push(t.material); this.src.push({ x, y: y - .3, z, c, k: 95, indoor: x < 0 }); }
    for (const [x, y, z, c, k, bare] of this.level.lights || []) { const t = new THREE.Mesh(new THREE.BoxGeometry(2.2, .08, .2), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.9) })); t.position.set(x, y, z); if (!k) this.g.add(t); this.src.push({ x, y: y - .3, z, c, k: k || 95 }); if (!bare) { halo.push([x, y - .1, z, c, 2.2]); this.pool(tex, x, z, c, 6); } }
    for (const [x, y, z] of this.warm || []) { this.src.push({ x, y, z, c: 0xffb060, k: 12 }); halo.push([x, y + .15, z, 0xffb060, 1.2]); }
    for (const [x, y, z, c, s] of halo) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: c, blending: THREE.AdditiveBlending, transparent: true, opacity: .3, depthWrite: false })); h.position.set(x, y, z); h.scale.setScalar(s); this.g.add(h); (this.dimGlow ||= []).push({ m: h.material, x, o: .3 }); }
  }
  pool(tex, x, z, c, r) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: tex, color: c, blending: THREE.AdditiveBlending, transparent: true, opacity: .1, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .03, z); this.g.add(m); (this.dimGlow ||= []).push({ m: m.material, x, o: .1 }); }
  lights() {
    const L = this.L; this.g.add(this.hm = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2])); const s = this.sun = new THREE.DirectionalLight(L.sun[0], L.sun[1]); s.position.set(...L.sunDir); if (!this.mobile) { s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const c = s.shadow.camera; c.left = c.bottom = -36; c.right = c.top = 36; c.near = 5; c.far = 130; s.shadow.bias = -.0006; s.shadow.normalBias = .04; } this.g.add(s, s.target);
    this.pts = Array.from({ length: this.mobile ? 3 : 7 }, () => { const p = new THREE.PointLight(0xffffff, 0, 30, 1.6); this.g.add(p); return p; });
    if (/^(sky|magma|forge|deep|rail|tower|nulla)$/.test(this.level.theme)) { this.tm = { value: 0 }; return; }
    const sky = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { cl: { value: new THREE.Color(L.cloud?.[0] || 0) }, ck: { value: L.cloud?.[1] || 0 }, sd: { value: new THREE.Vector3(...L.sunDir).normalize() }, sk: { value: L.disc || 0 }, t: this.tm = { value: 0 }, a: { value: new THREE.Color(L.sky[0]) }, b: { value: new THREE.Color(L.sky[1]) }, c: { value: new THREE.Color(L.sky[2]) } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t,ck,sk;uniform vec3 a,b,c,cl,sd;varying vec3 p;float h(vec2 q){vec2 a=fract(q*vec2(.1031,.1130)+.5);a+=dot(a,a.yx+3.333);return fract((a.x+a.y)*a.x*7.31);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 d=normalize(p);float y=d.y;vec3 k=mix(c,mix(b,a,smoothstep(.05,.6,y)),smoothstep(-.02,.22,y));vec2 q=d.xz/(max(y,.02)+.22)*1.6+t*.008;float f=n(q)*.5+n(q*2.1+3.)*.28+n(q*4.3)*.15+n(q*9.)*.07;f=smoothstep(.34,.78,f);vec3 g=mix(vec3(.10,.13,.20),vec3(.34,.22,.30),smoothstep(.5,.05,y));if(ck>0.){k=mix(k,cl,f*ck*smoothstep(-.02,.12,y));float s=max(dot(d,sd),0.);k+=sk*vec3(1.,.86,.62)*(pow(s,900.)*6.+pow(s,24.)*.35);}else k+=g*f*(.35+.75*smoothstep(.75,.05,y));gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); sky.renderOrder = -1; this.g.add(sky);
    if (L.closed || L.noCity) return;
    // 遠方城市：近、中、遠三層樓群，窗戶用程式點亮，樓頂有警示燈與直條霓虹
    let k = 5; const R = () => (k = (k * 16807) % 2147483647) / 2147483647, n = this.mobile ? 90 : 170, bg = new THREE.BoxGeometry(1, 1, 1), im = new THREE.InstancedMesh(bg, new THREE.ShaderMaterial({ uniforms: { t: this.tm, f: { value: new THREE.Color(L.fog) } }, vertexShader: 'attribute float s;varying vec3 p,z,n;varying float r;void main(){z=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));p=(position+.5)*z;n=normal;r=s;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t;uniform vec3 f;varying vec3 p,z,n;varying float r;float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
      void main(){float d=gl_FragCoord.z/gl_FragCoord.w,w=abs(n.x)>.5?z.z:z.x,x=abs(n.x)>.5?p.z:p.x;vec3 k=vec3(.016,.022,.034)*(1.+n.x*.35);if(abs(n.y)<.5){vec2 g=vec2(x/1.7,p.y/3.1),i=floor(g),q=fract(g);float on=step(.80-.18*sin(r*40.),h(i+r*91.))*step(.22,q.x)*step(q.x,.80)*step(.28,q.y)*step(q.y,.74);float fl=step(.93,h(vec2(i.y,r*7.)));vec3 c=mix(vec3(1.,.70,.38),vec3(.55,.78,1.),step(.62,h(vec2(r,i.y*.3))));k+=c*on*(.18+.6*h(i*3.1+r))+c*fl*.10*step(.12,q.y);float e=abs(x-w*(.2+.6*h(vec2(r,2.))));if(r>.72)k+=mix(vec3(1.,.15,.5),vec3(.1,.7,1.),step(.86,r))*smoothstep(.55,.1,e)*step(z.y*.35,p.y)*1.5;float band=abs(p.y-z.y*.93);if(r<.25)k+=vec3(.2,.7,1.)*smoothstep(.5,.1,band);}
      k=mix(k,f*1.05,1.-exp(-d*d*.0000155));k+=vec3(.16,.09,.12)*smoothstep(34.,0.,p.y)*.35;gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), n), m = new THREE.Matrix4(), ss = new Float32Array(n), tips = []; for (let i = 0; i < n; i++) { const a = R() * 6.283, L3 = i % 3, r = [104, 150, 215][L3] + R() * 34, h = [26, 48, 80][L3] + R() * [38, 60, 90][L3], w = 9 + R() * 15, x = Math.cos(a) * r, z = Math.sin(a) * r * .86; ss[i] = R(); m.compose(V(x, h / 2, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (R() * 4 | 0) * .39), V(w, h, 9 + R() * 15)); im.setMatrixAt(i, m); if (h > 85) tips.push(x, h + 1.5, z); } bg.setAttribute('s', new THREE.InstancedBufferAttribute(ss, 1)); im.frustumCulled = false; this.g.add(im);
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tips, 3)); this.g.add(this.tips = new THREE.Points(tg, new THREE.PointsMaterial({ color: 0xff2a22, size: 3.2, map: radial(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  }
  /** 空中車流：沿固定航道移動的車燈 */
  traffic() {
    const n = this.mobile ? 70 : 170, a = new Float32Array(n * 4), p = new Float32Array(n * 3), lanes = [[0, 44, -78, 1], [0, 52, 84, -1], [1, 60, -96, 1], [1, 48, 100, -1], [0, 74, -120, -1]]; for (let i = 0; i < n; i++) { const L = lanes[i % 5]; a.set([L[0], L[1] + Math.random() * 3, L[2] + Math.random() * 4, L[3] * (13 + Math.random() * 5)], i * 4); p[i * 3] = Math.random() * 420; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: this.tm }, vertexShader: 'attribute vec4 a;uniform float t;varying vec3 c;void main(){float x=mod(position.x+t*a.w,420.)-210.;vec3 p=a.x<.5?vec3(x,a.y,a.z):vec3(a.z,a.y,x);vec4 m=viewMatrix*vec4(p,1.);vec3 f=a.x<.5?vec3(sign(a.w),0.,0.):vec3(0.,0.,sign(a.w));c=dot(f,cameraPosition-p)>0.?vec3(1.,.93,.78):vec3(1.,.12,.08);gl_Position=projectionMatrix*m;gl_PointSize=clamp(520./-m.z,2.,9.);}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*exp(-d*d*4.),1.);}' })); m.frustumCulled = false; this.g.add(m);
  }
  /** 人孔蓋冒出的蒸氣 */
  steam() {
    const at = [[-51, -2.6], [-43, 1.2], [-54, -28], [-18, -28], [-10, 31], [6, 10], [55, 2]], per = this.mobile ? 5 : 9, n = at.length * per, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; const o = [], c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.3, r = Math.random() * 17, X = 32 + Math.cos(a) * r, Y = 32 + Math.sin(a) * r, l = x.createRadialGradient(X, Y, 0, X, Y, 14); l.addColorStop(0, 'rgba(255,255,255,.16)'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(0, 0, 64, 64); }
    for (const [a, b] of at) for (let i = 0; i < per; i++) o.push(a, i / per, b, Math.random()); g.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(o), 4)); g.instanceCount = n; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.tm, map: { value: new THREE.CanvasTexture(c) } }, vertexShader: 'attribute vec4 o;uniform float t;varying vec2 u;varying float a;void main(){float k=fract(o.y+t*.13),r=o.w*6.28+t*(o.w-.5);vec4 m=viewMatrix*vec4(o.x+sin(k*4.+o.w*9.)*.25*k+k*k*.7,.1+k*3.1,o.z+cos(k*3.+o.w*5.)*.2*k,1.);m.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy*(.5+k*1.9);u=uv;a=smoothstep(0.,.12,k)*pow(1.-k,1.5)*.42*smoothstep(.6,2.5,-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform sampler2D map;varying vec2 u;varying float a;void main(){gl_FragColor=vec4(.30,.34,.42,texture2D(map,u).a*a);}' })); m.frustumCulled = false; m.renderOrder = 3; this.g.add(m);
  }
  rain() {
    const n = this.mobile ? 700 : 2200, p = new Float32Array(n * 6), s = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 40 - 20, y = Math.random() * 18, z = Math.random() * 40 - 20; p.set([x, y, z, x, y, z], i * 6); s[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(s, 1)); this.rn = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: V(0, 0, 0) } }, vertexShader: 'attribute float e;uniform float t;uniform vec3 c;varying float a;void main(){vec3 p=position;p.y=mod(p.y-t*17.,18.);p.xz=mod(p.xz-c.xz+20.,40.)-20.+c.xz;p.y+=max(0.,c.y-9.);p.y+=e*.55;p.x+=e*.05;a=(1.-e)*.24+.03;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.7,.8,.95,a);}' })); this.rn.frustumCulled = false; this.g.add(this.rn);
    if (this.mobile) return; const N = 420, q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), d = new THREE.InstancedBufferGeometry(), o = new Float32Array(N * 3).map(() => Math.random()); d.index = q.index; d.attributes.position = q.attributes.position; d.attributes.uv = q.attributes.uv; d.setAttribute('o', new THREE.InstancedBufferAttribute(o, 3)); d.instanceCount = N; const sp = new THREE.Mesh(d, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.rn.material.uniforms, vertexShader: 'attribute vec3 o;uniform float t;uniform vec3 c;varying vec2 u;varying float k;float h(float n){return fract(sin(n*91.3)*4758.5);}void main(){float s=t*(1.6+o.z)+o.y*9.,i=floor(s);k=fract(s);vec2 g=vec2(h(i+o.x*31.),h(i*1.7+o.y*57.))*18.;g=mod(g-c.xz+9.,18.)-9.+c.xz;u=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*vec4(vec3(g.x,.045,g.y)+position*(.06+k*.26),1.);}', fragmentShader: 'varying vec2 u;varying float k;void main(){float r=length(u);gl_FragColor=vec4(vec3(.55,.66,.82)*smoothstep(.22,.0,abs(r-.72))*(1.-k)*.42,1.);}' })); sp.frustumCulled = false; sp.renderOrder = 2; this.rn.add(sp);
  }
  environment(renderer) {
    const s = new THREE.Scene(), L = this.L, add = (w, h, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    if (this.level.theme === 'sky') { s.background = new THREE.Color(0x8fa8d4); add(120, 120, 0xe8d8d4, .8, 0, -14, 0); for (let i = 0; i < 12; i++) { const a = i * .524; add(11, 5, new THREE.Color(0x8a90b8).lerp(new THREE.Color(0xffb078), Math.max(0, Math.cos(a - .848)) ** 2), 1.1, Math.cos(a) * 20, 1.5, Math.sin(a) * 20); } add(4, 4, 0xffd8a8, 16, 12.8, 6.4, 14.5); add(50, 50, 0x4a74b8, .9, 0, 26, 0); const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(s, .02, .1, 100).texture; pm.dispose(); return; }
    if (this.level.theme === 'coast') { s.background = new THREE.Color(0x8cc4ec); add(120, 120, 0xdcc8a0, .8, 0, -14, 0); for (let i = 0; i < 12; i++) { const a = i * .524; add(11, 4, i % 3 ? 0xe8f6fc : 0x5ab8d8, i % 3 ? 1.3 : .8, Math.cos(a) * 20, 2, Math.sin(a) * 20); } add(3.4, 3.4, 0xfff0d0, 22, 9.4, 15.2, 7.2); add(50, 50, 0x3a88d8, .9, 0, 26, 0); const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(s, .02, .1, 100).texture; pm.dispose(); return; }
    if (this.level.theme === 'deep') { s.background = new THREE.Color(0x0a1c22); add(120, 120, 0x0a1618, .8, 0, -14, 0); for (let i = 0; i < 12; i++) { const a = i * .524; add(8, 1.4, i % 3 ? 0x9fdce4 : 0xffc890, i % 3 ? 2.2 : 2.8, Math.cos(a) * 20, 4 + (i % 4) * 2, Math.sin(a) * 20); } for (let i = 0; i < 6; i++) add(6, 1, 0xdff6f4, 7, Math.cos(i * 1.05) * 8, 16, Math.sin(i * 1.05) * 8); const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(s, .02, .1, 100).texture; pm.dispose(); return; }
    if (this.level.theme === 'tower') { s.background = new THREE.Color(0x6a625c); add(120, 120, 0x6a5a4a, .7, 0, -14, 0); for (let i = 0; i < 12; i++) { const a = i * .524; add(8, 7, i > 2 && i < 6 ? 0xffb878 : 0x8a90b0, i > 2 && i < 6 ? 2.2 : 1.0, Math.cos(a) * 20, 4, Math.sin(a) * 20); add(.8, 9, 0x2a2420, 1, Math.cos(a + .26) * 18, 4, Math.sin(a + .26) * 18); } add(3, 3, 0xffd8a0, 16, 13, 6, 15); for (let i = 0; i < 5; i++) add(10, .7, 0xfff0dc, 6, -10 + i * 5, 16, i % 2 ? 5 : -5); const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(s, .02, .1, 100).texture; pm.dispose(); return; }
    if (this.level.theme === 'nulla') { s.background = new THREE.Color(0x8894a8); add(120, 120, 0x8a94a4, .8, 0, -14, 0); for (let i = 0; i < 12; i++) { const a = i * .524; add(9, 5, 0xc4d0e0, 1.25, Math.cos(a) * 20, 2, Math.sin(a) * 20); add(1.2, 6, i % 4 ? 0xbfe4ff : 0xffc890, 5, Math.cos(a + .26) * 18, 6 + (i % 3) * 2, Math.sin(a + .26) * 18); } add(60, 60, 0x2c3450, 1, 0, 26, 0); for (let i = 0; i < 9; i++) add(2.4, 1, i % 3 ? 0xffc890 : 0x9fd8ff, 5, -12 + (i % 3) * 12, 20, -10 + (i / 3 | 0) * 10); const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(s, .02, .1, 100).texture; pm.dispose(); return; }
    if (this.level.theme === 'rail') { s.background = new THREE.Color(0x3c405e); add(120, 120, 0x2a2624, .8, 0, -14, 0); for (let i = 0; i < 12; i++) { const a = i * .524; add(9, 5, i ? [0x5a587a, 0x7a6058, 0x4a5a80][i % 3] : 0xff9a68, i ? 1.1 : 2.2, Math.cos(a) * 20, 3, Math.sin(a) * 20); add(1.6, 1.2, i % 3 ? 0xffcf98 : 0xa8d0ff, 9, Math.cos(a + .26) * 18, 3 + (i % 4) * 2, Math.sin(a + .26) * 18); } for (let i = 0; i < 4; i++) add(9, 1.1, 0xfff0dc, 7, -9 + i * 6, 16, i % 2 ? 4 : -4); const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(s, .02, .1, 100).texture; pm.dispose(); return; }
    if (/magma|forge/.test(this.level.theme)) { s.background = new THREE.Color(0x3a1c12); add(120, 120, 0xff5a18, 1.1, 0, -14, 0); for (let i = 0; i < 12; i++) { const a = i * .524; add(9, 3, i % 3 ? 0xffc890 : 0xff7a30, i % 3 ? 2.2 : 3.4, Math.cos(a) * 20, 5 + (i % 4) * 2, Math.sin(a) * 20); } for (let i = 0; i < 6; i++) add(5, 1.4, 0xfff0dc, 9, Math.cos(i * 1.05) * 9, 17, Math.sin(i * 1.05) * 9); const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(s, .02, .1, 100).texture; pm.dispose(); return; }
    s.background = new THREE.Color(L.sky[1]).multiplyScalar(.55); add(80, 80, 0x0a0c10, 1, 0, -14, 0); for (let i = 0; i < 9; i++) { const a = i * .7, ar = this.level.theme === 'arena', c = (ar ? [0x8f7cff, 0x9fc4ff, 0xff4fa0, 0x6fa8ff, 0x49c8ff, 0xb06bff, 0xff6ab8, 0xd0c4ff, 0xd6e6ff] : [0xffc88a, 0x9fc4ff, 0xff4fa0, 0xffc88a, 0x49c8ff, 0xffe2b0, 0xffc88a, 0x7dffb0, 0xd6e6ff])[i]; add(i % 3 ? 1.6 : 7, i % 3 ? 2.2 : 1.8, c, i % 3 ? 14 : ar ? 2.2 : 4, Math.cos(a) * 20, 4 + (i % 4) * 2.4, Math.sin(a) * 20); } add(12, 8, 0x9fb6dd, 1.6, -10, 24, 8);
    const pm = new THREE.PMREMGenerator(renderer); this.env = pm.fromScene(s, .02, .1, 100).texture; pm.dispose();
  }
  attach(scene, renderer) { this.sc = scene; this.zn = null; scene.add(this.g); scene.fog = new THREE.FogExp2(this.L.fog, this.L.dens); for (const q of ['room', 'roomL']) if (this.mats[q]) { const u = this.mats[q].mat.uniforms; u.fogC.value.copy(scene.fog.color); u.dens.value = this.L.dens; } scene.environment = this.env; scene.environmentIntensity = 1; renderer.toneMappingExposure = this.L.exposure; }
  dispose() { this.g.removeFromParent(); this.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.env.dispose?.(); }
  update(dt, cam, inside) {
    this.t += dt; this.tm.value = this.tmr.value = this.t; for (const f of this.anim) f(this.t, dt, cam); const t = this.t, src = this.src; if (this.rn) { this.rn.material.uniforms.t.value = t; this.rn.material.uniforms.c.value.copy(cam); this.rn.visible = !inside; }
    // 走進不同區域，環境光、霧、反射慢慢換
    const air = AIRS[this.level.theme]; if (air && this.sc) { const z = air.find(a => cam.x < a.to && (!a.z || (cam.z > a.z[0] && cam.z < a.z[1]))), k = this.zn ? Math.min(1, dt * 1.8) : 1; if (!z.c) z.c = [z.hemi[0], z.hemi[1], z.fog].map(v => new THREE.Color(v)); this.zn = z; this.hm.color.lerp(z.c[0], k); this.hm.groundColor.lerp(z.c[1], k); this.hm.intensity += (z.hemi[2] - this.hm.intensity) * k; this.sun.intensity += (z.sun - this.sun.intensity) * k; this.sc.fog.color.lerp(z.c[2], k); this.sc.fog.density += (z.dens - this.sc.fog.density) * k; this.sc.environmentIntensity += (z.env - this.sc.environmentIntensity) * k; }
    // 真的光源只有幾盞，永遠給離你最近的燈；用漸變避免跳動
    this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = .3; const near = src.filter(s => (!s.indoor || this.on) && !(this.cutX != null && this.cutX > s.x) && !(this.dk > .5 && this.dimRoom && s.x > this.dimRoom[0] && s.x < this.dimRoom[1])).map(s => [Math.hypot(s.x - cam.x, s.z - cam.z), s]).sort((a, b) => a[0] - b[0]).slice(0, this.pts.length).map(a => a[1]), keep = this.pts.map(p => p.s); for (const p of this.pts) if (p.s && !near.includes(p.s)) p.want = 0; for (const s of near) if (!keep.includes(s)) { const p = this.pts.find(q => !q.s || (!near.includes(q.s) && q.intensity < .5)); if (p) { p.s = s; p.position.set(s.x, s.y, s.z); p.color.set(s.c); p.intensity = 0; } } for (const p of this.pts) if (p.s && near.includes(p.s)) p.want = p.s.k; }
    for (const p of this.pts) p.intensity += ((p.want || 0) - p.intensity) * Math.min(1, dt * 6);
    if (this.tubes) this.tubes.forEach((m, i) => { const on = i > 4 || this.on; m.color.setScalar(on ? 1.8 : .06); });
    for (const m of this.fl) m.color.setScalar(Math.sin(t * 31) * Math.sin(t * 7.3) > .82 ? .5 : 1.25); if (this.tip) this.tip.material.color.setRGB(Math.sin(t * 3) > 0 ? 3 : .3, .1, .1); if (this.core) { const k = 1 + (this.charge || 0) * 1.6 * (.75 + .25 * Math.sin(t * 8)); this.core.color.setRGB(.28 * k, .8 * k, 1.1 * k); }
    this.sun.position.set(cam.x + this.L.sunDir[0], this.L.sunDir[1], cam.z + this.L.sunDir[2]); this.sun.target.position.set(cam.x, 0, cam.z);
  }
}
